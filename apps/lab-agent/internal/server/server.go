package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/kinddriver"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/ws"
)

// Options configures the lab-agent HTTP and PTY WebSocket server.
type Options struct {
	AllowedOrigins []string
	AgentSecret    string
}

type problemDetail struct {
	Type        string `json:"type"`
	Title       string `json:"title"`
	Status      int    `json:"status"`
	Detail      string `json:"detail"`
	Code        string `json:"code,omitempty"`
	Remediation string `json:"remediation,omitempty"`
}

// New builds the lab-agent HTTP handler tree with strict Origin and session-token security.
func New(mgr *kinddriver.Manager, opts Options) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "kea-lab-agent"})
	})

	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		rep := mgr.Preflight(r.Context())
		if !rep.Ready {
			writeProblem(w, problemDetail{
				Type:        "https://kea.dev/problems/runtime-unavailable",
				Title:       "Local Kubernetes Runtime Not Ready",
				Status:      http.StatusServiceUnavailable,
				Detail:      rep.Diagnostic,
				Code:        rep.FailureCode,
				Remediation: rep.RemediationCommand,
			})
			return
		}
		writeJSON(w, http.StatusOK, rep)
	})

	mux.HandleFunc("GET /v1/preflight", func(w http.ResponseWriter, r *http.Request) {
		rep := mgr.Preflight(r.Context())
		writeJSON(w, http.StatusOK, rep)
	})

	mux.HandleFunc("POST /v1/sessions", func(w http.ResponseWriter, r *http.Request) {
		if !authorizeAgent(r, opts.AgentSecret) {
			writeProblem(w, problemDetail{
				Type:   "https://kea.dev/problems/unauthorized",
				Title:  "Unauthorized",
				Status: http.StatusUnauthorized,
				Detail: "Valid X-KEA-Agent-Secret header required.",
				Code:   "UNAUTHORIZED",
			})
			return
		}

		var body struct {
			LabID string `json:"labId"`
		}
		_ = json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&body)
		if strings.TrimSpace(body.LabID) == "" {
			body.LabID = "default-lab"
		}

		sess, rep, err := mgr.Provision(r.Context(), body.LabID)
		if err != nil {
			switch {
			case errors.Is(err, kinddriver.ErrRuntimeUnavailable):
				writeProblem(w, problemDetail{
					Type:        "https://kea.dev/problems/runtime-unavailable",
					Title:       "Local Lab Runtime Unavailable",
					Status:      http.StatusServiceUnavailable,
					Detail:      rep.Diagnostic,
					Code:        rep.FailureCode,
					Remediation: rep.RemediationCommand,
				})
			case errors.Is(err, kinddriver.ErrClusterLimit):
				writeProblem(w, problemDetail{
					Type:        "https://kea.dev/problems/cluster-limit-reached",
					Title:       "Active Local Cluster Limit Reached",
					Status:      http.StatusTooManyRequests,
					Detail:      err.Error(),
					Code:        "MAX_LOCAL_CLUSTERS",
					Remediation: "Teardown the active local lab session before provisioning another cluster (30 GB Podman budget).",
				})
			default:
				writeProblem(w, problemDetail{
					Type:   "https://kea.dev/problems/provision-failed",
					Title:  "Cluster Provisioning Failed",
					Status: http.StatusBadGateway,
					Detail: err.Error(),
					Code:   "PROVISION_FAILED",
				})
			}
			return
		}

		writeJSON(w, http.StatusCreated, map[string]any{
			"session":       sess,
			"terminalToken": sess.Token,
			"preflight":     rep,
		})
	})

	mux.HandleFunc("GET /v1/sessions/{id}", func(w http.ResponseWriter, r *http.Request) {
		sess, err := mgr.Get(r.PathValue("id"))
		if err != nil {
			writeProblem(w, problemDetail{
				Type:   "https://kea.dev/problems/session-not-found",
				Title:  "Lab Session Not Found",
				Status: http.StatusNotFound,
				Detail: err.Error(),
				Code:   "SESSION_NOT_FOUND",
			})
			return
		}
		writeJSON(w, http.StatusOK, sess)
	})

	mux.HandleFunc("DELETE /v1/sessions/{id}", func(w http.ResponseWriter, r *http.Request) {
		if !authorizeAgent(r, opts.AgentSecret) {
			writeProblem(w, problemDetail{Status: http.StatusUnauthorized, Detail: "Unauthorized", Code: "UNAUTHORIZED"})
			return
		}
		if err := mgr.Teardown(r.Context(), r.PathValue("id")); err != nil {
			status := http.StatusInternalServerError
			if errors.Is(err, kinddriver.ErrSessionNotFound) {
				status = http.StatusNotFound
			}
			writeProblem(w, problemDetail{Status: status, Detail: err.Error(), Code: "TEARDOWN_FAILED"})
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})

	mux.HandleFunc("POST /v1/sessions/{id}/apply", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			YAML string `json:"yaml"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10)).Decode(&req); err != nil {
			writeProblem(w, problemDetail{Status: http.StatusBadRequest, Detail: "Invalid JSON payload", Code: "INVALID_JSON"})
			return
		}
		out, err := mgr.ApplyManifest(r.Context(), r.PathValue("id"), req.YAML)
		if err != nil {
			status := http.StatusBadRequest
			if errors.Is(err, kinddriver.ErrUnsafeManifest) {
				status = http.StatusUnprocessableEntity
			} else if errors.Is(err, kinddriver.ErrSessionNotFound) {
				status = http.StatusNotFound
			}
			writeProblem(w, problemDetail{
				Type:   "https://kea.dev/problems/apply-failed",
				Title:  "Manifest Apply Rejected",
				Status: status,
				Detail: err.Error() + " " + out,
				Code:   "MANIFEST_APPLY_FAILED",
			})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"output": out})
	})

	mux.HandleFunc("POST /v1/sessions/{id}/verify", func(w http.ResponseWriter, r *http.Request) {
		res, err := mgr.Verify(r.Context(), r.PathValue("id"))
		if err != nil {
			status := http.StatusBadGateway
			if errors.Is(err, kinddriver.ErrSessionNotFound) {
				status = http.StatusNotFound
			}
			writeProblem(w, problemDetail{Status: status, Detail: err.Error(), Code: "VERIFY_FAILED"})
			return
		}
		writeJSON(w, http.StatusOK, res)
	})

	mux.HandleFunc("POST /v1/sessions/{id}/assertions", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Assertions []kinddriver.AssertionSpec `json:"assertions"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 128<<10)).Decode(&req); err != nil {
			writeProblem(w, problemDetail{Status: http.StatusBadRequest, Detail: "Invalid assertions JSON", Code: "INVALID_JSON"})
			return
		}
		res, err := mgr.EvaluateAssertions(r.Context(), r.PathValue("id"), req.Assertions)
		if err != nil {
			status := http.StatusBadGateway
			if errors.Is(err, kinddriver.ErrSessionNotFound) {
				status = http.StatusNotFound
			}
			writeProblem(w, problemDetail{Status: status, Detail: err.Error(), Code: "ASSERTIONS_EVAL_FAILED"})
			return
		}
		writeJSON(w, http.StatusOK, res)
	})

	mux.HandleFunc("GET /v1/sessions/{id}/terminal", func(w http.ResponseWriter, r *http.Request) {
		origin := strings.TrimSpace(r.Header.Get("Origin"))
		if len(opts.AllowedOrigins) > 0 && !slices.Contains(opts.AllowedOrigins, origin) {
			writeProblem(w, problemDetail{
				Type:   "https://kea.dev/problems/forbidden-origin",
				Title:  "Forbidden WebSocket Origin",
				Status: http.StatusForbidden,
				Detail: fmt.Sprintf("Origin %q is not allowlisted for lab terminal access.", origin),
				Code:   "FORBIDDEN_ORIGIN",
			})
			return
		}

		token := strings.TrimSpace(r.URL.Query().Get("token"))
		if token == "" {
			token = strings.TrimPrefix(strings.TrimSpace(r.Header.Get("Authorization")), "Bearer ")
		}
		id := r.PathValue("id")
		sess, ok := mgr.ValidateToken(id, token)
		if !ok {
			writeProblem(w, problemDetail{
				Type:   "https://kea.dev/problems/unauthorized",
				Title:  "Invalid Terminal Token",
				Status: http.StatusUnauthorized,
				Detail: "Valid session terminal token is required.",
				Code:   "INVALID_TERMINAL_TOKEN",
			})
			return
		}

		conn, err := ws.Upgrade(w, r)
		if err != nil {
			return
		}
		defer conn.Close()

		serveSessionTerminal(r.Context(), conn, mgr, sess)
	})

	return mux
}

func serveSessionTerminal(ctx context.Context, conn *ws.Conn, mgr *kinddriver.Manager, sess *kinddriver.Session) {
	prompt := fmt.Sprintf("\r\n\x1b[36mkea[%s:%s]\x1b[0m$ ", sess.ClusterName, sess.Namespace)
	_ = conn.WriteText(fmt.Sprintf("Connected to real ephemeral cluster %s (namespace: %s, PSS: restricted).\r\nType 'kubectl get pods', 'kubectl get events', or 'help'.%s", sess.ClusterName, sess.Namespace, prompt))

	var line strings.Builder
	for {
		op, payload, err := conn.ReadFrame()
		if err != nil {
			return
		}
		switch op {
		case ws.OpClose:
			return
		case ws.OpPing:
			_ = conn.WritePong(payload)
		case ws.OpText:
			text := string(payload)
			// Ignore JSON xterm resize control frames cleanly
			if strings.HasPrefix(text, `{"type":"resize"`) {
				continue
			}
			for _, ch := range text {
				switch ch {
				case '\r', '\n':
					cmd := strings.TrimSpace(line.String())
					line.Reset()
					_ = conn.WriteText("\r\n")
					if cmd == "" {
						_ = conn.WriteText(prompt)
						continue
					}
					if cmd == "help" {
						_ = conn.WriteText("Scoped session commands: kubectl <get|describe|logs|events|top|explain|version|api-resources>, clear, help\r\n" + prompt)
						continue
					}
					if cmd == "clear" {
						_ = conn.WriteText("\x1b[2J\x1b[H" + prompt)
						continue
					}
					cmdCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
					out, cmdErr := mgr.RunKubectl(cmdCtx, sess.ID, cmd)
					cancel()
					if out != "" {
						normalized := strings.ReplaceAll(out, "\n", "\r\n")
						_ = conn.WriteText(normalized)
						if !strings.HasSuffix(normalized, "\r\n") {
							_ = conn.WriteText("\r\n")
						}
					}
					if cmdErr != nil {
						_ = conn.WriteText("\x1b[31m" + cmdErr.Error() + "\x1b[0m\r\n")
					}
					_ = conn.WriteText(prompt)
				case '\x7f', '\b':
					cur := line.String()
					if len(cur) > 0 {
						line.Reset()
						line.WriteString(cur[:len(cur)-1])
						_ = conn.WriteText("\b \b")
					}
				case '\x03':
					line.Reset()
					_ = conn.WriteText("^C\r\n" + prompt)
				default:
					line.WriteRune(ch)
					_ = conn.WriteText(string(ch))
				}
			}
		}
	}
}

func authorizeAgent(r *http.Request, secret string) bool {
	if secret == "" {
		return true
	}
	return r.Header.Get("X-KEA-Agent-Secret") == secret
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeProblem(w http.ResponseWriter, p problemDetail) {
	if p.Title == "" {
		p.Title = http.StatusText(p.Status)
	}
	w.Header().Set("Content-Type", "application/problem+json; charset=utf-8")
	w.WriteHeader(p.Status)
	_ = json.NewEncoder(w).Encode(p)
}
