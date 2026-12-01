package labs

import (
	"bufio"
	"bytes"
	"encoding/json"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestSessionsHandlerLifecycleAndNoSilentFallback(t *testing.T) {
	// 1. Offline local agent & disabled remote driver -> both must return honest 503 Problem Details
	hOffline := NewSessionsHandler(
		NewLocalAgentDriver("http://127.0.0.1:1", ""),
		NewRemoteProvisionerDriver(false, "", ""),
	)

	offlineMux := http.NewServeMux()
	offlineMux.HandleFunc("POST /api/v1/labs/sessions", hOffline.HandleCreate)

	localRec := httptest.NewRecorder()
	offlineMux.ServeHTTP(localRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions", bytes.NewBufferString(`{"runtime":"local_kind","labId":"l3-pods"}`)))
	if localRec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 when local lab-agent unreachable, got %d (%s)", localRec.Code, localRec.Body.String())
	}

	remoteRec := httptest.NewRecorder()
	offlineMux.ServeHTTP(remoteRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions", bytes.NewBufferString(`{"runtime":"remote","labId":"l7-cks"}`)))
	if remoteRec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 when remote runtime disabled, got %d", remoteRec.Code)
	}

	badRuntimeRec := httptest.NewRecorder()
	offlineMux.ServeHTTP(badRuntimeRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions", bytes.NewBufferString(`{"runtime":"simulated","labId":"l3"}`)))
	if badRuntimeRec.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 for unsupported runtime, got %d", badRuntimeRec.Code)
	}

	// 2. Integration against live mock kea-lab-agent HTTP + WS upgrade server
	agentSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/v1/sessions":
			if r.Header.Get("X-KEA-Agent-Secret") != "s3cr3t" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			w.WriteHeader(http.StatusCreated)
			_ = json.NewEncoder(w).Encode(CreateSessionResult{
				Session: LabSession{
					ID:          "sess-123",
					LabID:       "l3-pods",
					ClusterName: "kea-sess-123",
					Namespace:   "kea-lab",
					RuntimeKind: "local_kind",
					Status:      "READY",
					CreatedAt:   time.Now().UTC(),
					ExpiresAt:   time.Now().UTC().Add(30 * time.Minute),
				},
				TerminalToken: "tok-xyz",
			})
		case r.Method == http.MethodGet && r.URL.Path == "/v1/sessions/sess-123":
			_ = json.NewEncoder(w).Encode(LabSession{ID: "sess-123", Status: "READY"})
		case r.Method == http.MethodPost && r.URL.Path == "/v1/sessions/sess-123/apply":
			_ = json.NewEncoder(w).Encode(map[string]string{"output": "pod/web created"})
		case r.Method == http.MethodPost && r.URL.Path == "/v1/sessions/sess-123/verify":
			_ = json.NewEncoder(w).Encode(VerifyResult{
				Passed: true,
				Checks: []VerifyCheck{{Name: "Workloads Running", Passed: true, Detail: "1/1 pods Running"}},
			})
		case r.Method == http.MethodDelete && r.URL.Path == "/v1/sessions/sess-123":
			w.WriteHeader(http.StatusNoContent)
		case r.Method == http.MethodGet && r.URL.Path == "/v1/sessions/sess-123/terminal":
			hj, ok := w.(http.Hijacker)
			if !ok {
				return
			}
			conn, rw, err := hj.Hijack()
			if err != nil {
				return
			}
			defer conn.Close()
			_, _ = rw.WriteString("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: proxied-ok\r\n\r\n")
			_ = rw.Flush()
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer agentSrv.Close()

	h := NewSessionsHandler(
		NewLocalAgentDriver(agentSrv.URL, "s3cr3t"),
		NewRemoteProvisionerDriver(false, "", ""),
	)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/labs/sessions", h.HandleCreate)
	mux.HandleFunc("GET /api/v1/labs/sessions/{id}", h.HandleGet)
	mux.HandleFunc("POST /api/v1/labs/sessions/{id}/apply", h.HandleApply)
	mux.HandleFunc("POST /api/v1/labs/sessions/{id}/verify", h.HandleVerify)
	mux.HandleFunc("DELETE /api/v1/labs/sessions/{id}", h.HandleDelete)
	mux.HandleFunc("GET /api/v1/labs/sessions/{id}/terminal", h.HandleTerminalWS)

	createRec := httptest.NewRecorder()
	mux.ServeHTTP(createRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions", bytes.NewBufferString(`{"runtime":"local_kind","labId":"l3-pods"}`)))
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 create session, got %d (%s)", createRec.Code, createRec.Body.String())
	}

	getRec := httptest.NewRecorder()
	mux.ServeHTTP(getRec, httptest.NewRequest(http.MethodGet, "/api/v1/labs/sessions/sess-123", nil))
	if getRec.Code != http.StatusOK {
		t.Fatalf("expected 200 get session, got %d", getRec.Code)
	}

	applyRec := httptest.NewRecorder()
	mux.ServeHTTP(applyRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions/sess-123/apply", bytes.NewBufferString(`{"yaml":"apiVersion: v1"}`)))
	if applyRec.Code != http.StatusOK || !strings.Contains(applyRec.Body.String(), "pod/web created") {
		t.Fatalf("unexpected apply response: %d %s", applyRec.Code, applyRec.Body.String())
	}

	verifyRec := httptest.NewRecorder()
	mux.ServeHTTP(verifyRec, httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions/sess-123/verify", nil))
	if verifyRec.Code != http.StatusOK || !strings.Contains(verifyRec.Body.String(), `"passed":true`) {
		t.Fatalf("unexpected verify response: %d %s", verifyRec.Code, verifyRec.Body.String())
	}

	// Test real WebSocket proxy upgrade through kea-api -> agentSrv
	apiSrv := httptest.NewServer(mux)
	defer apiSrv.Close()
	addr := strings.TrimPrefix(apiSrv.URL, "http://")
	tcpConn, err := net.Dial("tcp", addr)
	if err != nil {
		t.Fatal(err)
	}
	defer tcpConn.Close()
	wsReq := "GET /api/v1/labs/sessions/sess-123/terminal?token=tok-xyz HTTP/1.1\r\nHost: " + addr + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: abc\r\n\r\n"
	_, _ = tcpConn.Write([]byte(wsReq))
	resp, err := http.ReadResponse(bufio.NewReader(tcpConn), nil)
	if err != nil || resp.StatusCode != http.StatusSwitchingProtocols {
		t.Fatalf("expected 101 WS proxy upgrade, got resp=%v err=%v", resp, err)
	}

	delRec := httptest.NewRecorder()
	mux.ServeHTTP(delRec, httptest.NewRequest(http.MethodDelete, "/api/v1/labs/sessions/sess-123", nil))
	if delRec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 delete session, got %d", delRec.Code)
	}
}
