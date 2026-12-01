package server

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/kinddriver"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/ws"
)

type stubRunner struct {
	podmanReady bool
}

func (s *stubRunner) Run(_ context.Context, name string, args ...string) ([]byte, error) {
	switch name {
	case "kind":
		return []byte("kind v0.32.0"), nil
	case "podman":
		if !s.podmanReady {
			return []byte("dial tcp 127.0.0.1:50322: connectex"), errors.New("offline")
		}
		if len(args) > 0 && args[0] == "machine" {
			return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":true}]`), nil
		}
		if len(args) > 0 && args[0] == "info" {
			return []byte(`{}`), nil
		}
		return []byte(`{"Images":[{"Size":512000000}]}`), nil
	case "kubectl":
		joined := strings.Join(args, " ")
		if strings.Contains(joined, "get pods") {
			return []byte("NAME   STATUS\ndemo   Running"), nil
		}
		return []byte("v1.37.1"), nil
	}
	return nil, nil
}

func (s *stubRunner) RunWithStdin(_ context.Context, stdin, name string, args ...string) ([]byte, error) {
	return []byte("applied"), nil
}

func TestAgentProvisionOfflineReturns503NoFallback(t *testing.T) {
	mgr := kinddriver.NewManager(&stubRunner{podmanReady: false}, t.TempDir())
	h := New(mgr, Options{AllowedOrigins: []string{"http://localhost:5173"}})

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/v1/sessions", bytes.NewBufferString(`{"labId":"l3-pods"}`)))
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 when Podman offline, got %d (%s)", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Header().Get("Content-Type"), "application/problem+json") {
		t.Fatalf("expected Problem Details content type, got %s", rec.Header().Get("Content-Type"))
	}
}

func TestAgentWSOriginAndTokenSecurity(t *testing.T) {
	mgr := kinddriver.NewManager(&stubRunner{podmanReady: true}, t.TempDir())
	h := New(mgr, Options{
		AllowedOrigins: []string{"http://localhost:5173"},
		AgentSecret:    "agent-secret",
	})

	// Unauthorized session create rejected
	unauthRec := httptest.NewRecorder()
	h.ServeHTTP(unauthRec, httptest.NewRequest(http.MethodPost, "/v1/sessions", bytes.NewBufferString(`{"labId":"l3"}`)))
	if unauthRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without secret, got %d", unauthRec.Code)
	}

	// Authorized provision succeeds
	req := httptest.NewRequest(http.MethodPost, "/v1/sessions", bytes.NewBufferString(`{"labId":"l3"}`))
	req.Header.Set("X-KEA-Agent-Secret", "agent-secret")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 created, got %d (%s)", rec.Code, rec.Body.String())
	}

	var created struct {
		Session       kinddriver.Session `json:"session"`
		TerminalToken string             `json:"terminalToken"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}

	// Disallowed Origin rejected with 403
	badOriginReq := httptest.NewRequest(http.MethodGet, "/v1/sessions/"+created.Session.ID+"/terminal?token="+created.TerminalToken, nil)
	badOriginReq.Header.Set("Origin", "https://evil.example")
	badOriginRec := httptest.NewRecorder()
	h.ServeHTTP(badOriginRec, badOriginReq)
	if badOriginRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for disallowed Origin, got %d", badOriginRec.Code)
	}

	// Valid Origin + wrong token rejected with 401
	badTokReq := httptest.NewRequest(http.MethodGet, "/v1/sessions/"+created.Session.ID+"/terminal?token=wrong", nil)
	badTokReq.Header.Set("Origin", "http://localhost:5173")
	badTokRec := httptest.NewRecorder()
	h.ServeHTTP(badTokRec, badTokReq)
	if badTokRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for wrong token, got %d", badTokRec.Code)
	}

	// Live WebSocket upgrade & real kubectl command over WS
	srv := httptest.NewServer(h)
	defer srv.Close()

	addr := strings.TrimPrefix(srv.URL, "http://")
	tcpConn, err := net.Dial("tcp", addr)
	if err != nil {
		t.Fatal(err)
	}
	defer tcpConn.Close()

	upgradeReq := "GET /v1/sessions/" + created.Session.ID + "/terminal?token=" + created.TerminalToken + " HTTP/1.1\r\n" +
		"Host: " + addr + "\r\n" +
		"Origin: http://localhost:5173\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n" +
		"Sec-WebSocket-Version: 13\r\n\r\n"
	if _, err := tcpConn.Write([]byte(upgradeReq)); err != nil {
		t.Fatal(err)
	}

	br := bufio.NewReader(tcpConn)
	resp, err := http.ReadResponse(br, nil)
	if err != nil || resp.StatusCode != http.StatusSwitchingProtocols {
		t.Fatalf("expected 101 WS upgrade, got resp=%v err=%v", resp, err)
	}

	_ = tcpConn.SetReadDeadline(time.Now().Add(2 * time.Second))
	banner := make([]byte, 512)
	n, _ := br.Read(banner)
	if !strings.Contains(string(banner[:n]), "Connected to real ephemeral cluster") {
		t.Fatalf("expected cluster welcome banner, got %q", string(banner[:n]))
	}

	// Send interactive terminal command `kubectl get pods\r` over WS
	sendMaskedText := func(msg string) {
		data := []byte(msg)
		mask := [4]byte{0x21, 0x43, 0x65, 0x87}
		frame := []byte{0x81, 0x80 | byte(len(data)), mask[0], mask[1], mask[2], mask[3]}
		for i, b := range data {
			frame = append(frame, b^mask[i%4])
		}
		if _, err := tcpConn.Write(frame); err != nil {
			t.Fatal(err)
		}
	}
	sendMaskedText("help\r")
	sendMaskedText("kubectl get pods\r")
	buf := make([]byte, 1024)
	n2, _ := br.Read(buf)
	if n2 == 0 {
		t.Fatal("expected terminal response bytes over WS")
	}

	// Exercise Apply (422 unsafe & 200 safe), Verify, Get, Delete, Healthz, Readyz
	hRec := httptest.NewRecorder()
	h.ServeHTTP(hRec, httptest.NewRequest(http.MethodGet, "/healthz", nil))
	if hRec.Code != http.StatusOK {
		t.Fatalf("healthz failed: %d", hRec.Code)
	}

	rRec := httptest.NewRecorder()
	h.ServeHTTP(rRec, httptest.NewRequest(http.MethodGet, "/readyz", nil))
	if rRec.Code != http.StatusOK {
		t.Fatalf("readyz failed: %d", rRec.Code)
	}

	unsafeApply := httptest.NewRecorder()
	h.ServeHTTP(unsafeApply, httptest.NewRequest(http.MethodPost, "/v1/sessions/"+created.Session.ID+"/apply", bytes.NewBufferString(`{"yaml":"spec:\n  hostPID: true\n"}`)))
	if unsafeApply.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 on unsafe hostPID manifest, got %d", unsafeApply.Code)
	}

	safeApply := httptest.NewRecorder()
	h.ServeHTTP(safeApply, httptest.NewRequest(http.MethodPost, "/v1/sessions/"+created.Session.ID+"/apply", bytes.NewBufferString(`{"yaml":"apiVersion: v1\nkind: Pod\nmetadata:\n  name: demo\n"}`)))
	if safeApply.Code != http.StatusOK {
		t.Fatalf("expected 200 on safe manifest, got %d", safeApply.Code)
	}

	getRec := httptest.NewRecorder()
	h.ServeHTTP(getRec, httptest.NewRequest(http.MethodGet, "/v1/sessions/"+created.Session.ID, nil))
	if getRec.Code != http.StatusOK {
		t.Fatalf("expected 200 get session, got %d", getRec.Code)
	}

	delReq := httptest.NewRequest(http.MethodDelete, "/v1/sessions/"+created.Session.ID, nil)
	delReq.Header.Set("X-KEA-Agent-Secret", "agent-secret")
	delRec := httptest.NewRecorder()
	h.ServeHTTP(delRec, delReq)
	if delRec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 delete session, got %d", delRec.Code)
	}
	_ = ws.OpText
}
