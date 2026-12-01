package observability

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

type ctxKey string

const requestIDKey ctxKey = "request_id"

// NewLogger constructs a structured JSON logger suitable for production telemetry.
func NewLogger() *slog.Logger {
	return slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))
}

// RequestID extracts the trace/request ID from context if present.
func RequestID(ctx context.Context) string {
	if v, ok := ctx.Value(requestIDKey).(string); ok {
		return v
	}
	return ""
}

// Metrics stores atomic request and latency counters exposed on /metrics.
type Metrics struct {
	totalRequests atomic.Uint64
	error5xx      atomic.Uint64
	mu            sync.Mutex
	byStatus      map[int]uint64
}

// NewMetrics allocates a new Metrics registry.
func NewMetrics() *Metrics {
	return &Metrics{
		byStatus: make(map[int]uint64),
	}
}

func (m *Metrics) record(status int) {
	m.totalRequests.Add(1)
	if status >= 500 {
		m.error5xx.Add(1)
	}
	m.mu.Lock()
	m.byStatus[status]++
	m.mu.Unlock()
}

// Handler renders Prometheus text exposition metrics.
func (m *Metrics) Handler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		m.mu.Lock()
		snapshot := make(map[int]uint64, len(m.byStatus))
		for k, v := range m.byStatus {
			snapshot[k] = v
		}
		m.mu.Unlock()

		var sb strings.Builder
		sb.WriteString("# HELP kea_http_requests_total Total HTTP requests handled by kea-api.\n")
		sb.WriteString("# TYPE kea_http_requests_total counter\n")
		fmt.Fprintf(&sb, "kea_http_requests_total %d\n", m.totalRequests.Load())
		sb.WriteString("# HELP kea_http_requests_5xx_total Total 5xx HTTP responses.\n")
		sb.WriteString("# TYPE kea_http_requests_5xx_total counter\n")
		fmt.Fprintf(&sb, "kea_http_requests_5xx_total %d\n", m.error5xx.Load())
		for status, count := range snapshot {
			fmt.Fprintf(&sb, "kea_http_responses_by_status_total{status=%q} %d\n", strconv.Itoa(status), count)
		}

		w.Header().Set("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(sb.String()))
	}
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (sr *statusRecorder) WriteHeader(code int) {
	sr.status = code
	sr.ResponseWriter.WriteHeader(code)
}

// Middleware attaches X-Request-Id, records Prometheus metrics, and logs structured access entries.
func Middleware(logger *slog.Logger, metrics *Metrics, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		reqID := strings.TrimSpace(r.Header.Get("X-Request-Id"))
		if reqID == "" {
			reqID = randomID()
		}

		ctx := context.WithValue(r.Context(), requestIDKey, reqID)
		w.Header().Set("X-Request-Id", reqID)

		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r.WithContext(ctx))

		if metrics != nil {
			metrics.record(rec.status)
		}
		if logger != nil {
			logger.InfoContext(ctx, "http_request",
				"request_id", reqID,
				"method", r.Method,
				"path", r.URL.Path,
				"status", rec.status,
				"duration_ms", time.Since(start).Milliseconds(),
			)
		}
	})
}

func randomID() string {
	var b [8]byte
	if _, err := rand.Read(b[:]); err != nil {
		return strconv.FormatInt(time.Now().UnixNano(), 16)
	}
	return hex.EncodeToString(b[:])
}
