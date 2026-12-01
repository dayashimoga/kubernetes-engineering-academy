package ws

import (
	"bufio"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestWebSocketUpgradeAndTextEcho(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		conn, err := Upgrade(w, r)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		defer conn.Close()

		op, data, err := conn.ReadFrame()
		if err != nil {
			return
		}
		if op == OpText {
			_ = conn.WriteText("echo:" + string(data))
		}
	}))
	defer srv.Close()

	addr := strings.TrimPrefix(srv.URL, "http://")
	tcpConn, err := net.Dial("tcp", addr)
	if err != nil {
		t.Fatalf("dial test server: %v", err)
	}
	defer tcpConn.Close()

	req := "GET /terminal HTTP/1.1\r\n" +
		"Host: " + addr + "\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n" +
		"Sec-WebSocket-Version: 13\r\n\r\n"
	if _, err := tcpConn.Write([]byte(req)); err != nil {
		t.Fatal(err)
	}

	br := bufio.NewReader(tcpConn)
	resp, err := http.ReadResponse(br, nil)
	if err != nil {
		t.Fatalf("read upgrade response: %v", err)
	}
	if resp.StatusCode != http.StatusSwitchingProtocols {
		t.Fatalf("expected 101 Switching Protocols, got %d", resp.StatusCode)
	}
	if resp.Header.Get("Sec-WebSocket-Accept") != "s3pPLMBiTxaQ9kYGzzhZRbK+xOo=" {
		t.Fatalf("unexpected Sec-WebSocket-Accept: %s", resp.Header.Get("Sec-WebSocket-Accept"))
	}

	// Send masked client text frame "ping"
	mask := [4]byte{0x12, 0x34, 0x56, 0x78}
	msg := []byte("ping")
	frame := []byte{0x81, 0x80 | byte(len(msg)), mask[0], mask[1], mask[2], mask[3]}
	for i, b := range msg {
		frame = append(frame, b^mask[i%4])
	}
	if _, err := tcpConn.Write(frame); err != nil {
		t.Fatal(err)
	}

	// Read server unmasked text response
	clientConn := &Conn{netConn: tcpConn, rw: bufio.NewReadWriter(br, bufio.NewWriter(tcpConn))}
	op, payload, err := clientConn.ReadFrame()
	if err != nil {
		t.Fatalf("read response frame: %v", err)
	}
	if op != OpText || string(payload) != "echo:ping" {
		t.Fatalf("unexpected frame: op=%d payload=%q", op, string(payload))
	}
}
