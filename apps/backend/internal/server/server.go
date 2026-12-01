package server

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"slices"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/ai"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/exams"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/labs"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/progress"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/scenarios"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/studio"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/config"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/observability"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

// Dependencies wires all modular monolith components into the HTTP server.
type Dependencies struct {
	Config      config.Config
	Logger      *slog.Logger
	Metrics     *observability.Metrics
	Repo        store.ProgressRepository
	Curriculum  *curriculum.Service
	LabSessions *labs.SessionsHandler
	Scenarios   *scenarios.Service
	Studio      *studio.Service
	AI          *ai.Service
	Exams       *exams.Service
	ProbeAgent  func(ctx context.Context, baseURL string) labs.RuntimeCapability
}

// New constructs the hardened HTTP handler tree for kea-api.
func New(deps Dependencies) http.Handler {
	if deps.Metrics == nil {
		deps.Metrics = observability.NewMetrics()
	}
	if deps.ProbeAgent == nil {
		deps.ProbeAgent = labs.ProbeLocalAgent
	}
	if deps.Studio == nil {
		deps.Studio = studio.NewService()
	}
	if deps.AI == nil {
		deps.AI = ai.NewService(deps.Curriculum, ai.ProviderConfig{})
	}
	if deps.Exams == nil {
		deps.Exams = exams.NewService(deps.Curriculum, deps.Repo, deps.Scenarios, deps.Studio)
	}
	if deps.LabSessions == nil {
		deps.LabSessions = labs.NewSessionsHandler(
			labs.NewLocalAgentDriver(deps.Config.LabAgentURL, deps.Config.LabAgentSecret),
			labs.NewRemoteProvisionerDriver(deps.Config.RemoteLabEnabled, deps.Config.RemoteProvisionerURL, deps.Config.LabAgentSecret),
		)
	}

	currVer, k8sVer := deps.Curriculum.Version()
	progressHandler := progress.NewHandler(deps.Repo, currVer)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{
			"status":  "ok",
			"service": "kea-api",
		})
	})

	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		if err := deps.Repo.Ping(r.Context()); err != nil {
			problem.Write(w, r, problem.Detail{
				Type:   "https://kea.dev/problems/not-ready",
				Title:  "Service Not Ready",
				Status: http.StatusServiceUnavailable,
				Detail: err.Error(),
				Code:   "STORE_NOT_READY",
			})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"status":     "ready",
			"curriculum": currVer,
		})
	})

	mux.HandleFunc("GET /metrics", deps.Metrics.Handler())

	mux.HandleFunc("GET /api/v1/capabilities", func(w http.ResponseWriter, r *http.Request) {
		localCap := deps.ProbeAgent(r.Context(), deps.Config.LabAgentURL)
		remoteCap := labs.RuntimeCapability{
			Available: deps.Config.RemoteLabEnabled,
		}
		if !deps.Config.RemoteLabEnabled {
			remoteCap.Reason = "Remote lab provisioner is disabled in local mode."
		}

		writeJSON(w, http.StatusOK, labs.CapabilitiesResponse{
			CurriculumVersion: currVer,
			KubernetesVersion: k8sVer,
			SimulationEnabled: true,
			StrictNoFallback:  true,
			PodmanMaxGB:       deps.Config.PodmanMaxGB,
			Runtimes: map[string]labs.RuntimeCapability{
				"local_kind": localCap,
				"remote":     remoteCap,
			},
		})
	})

	mux.HandleFunc("GET /api/v1/curriculum/tracks", deps.Curriculum.HandleTracks)
	mux.HandleFunc("GET /api/v1/curriculum/lessons/{id}", deps.Curriculum.HandleLessonByID)
	mux.HandleFunc("GET /api/v1/search", deps.Curriculum.HandleSearch)

	mux.HandleFunc("GET /api/v1/progress", progressHandler.HandleList)
	mux.HandleFunc("POST /api/v1/progress/events", progressHandler.HandleEvent)

	mux.HandleFunc("POST /api/v1/labs/sessions", deps.LabSessions.HandleCreate)
	mux.HandleFunc("GET /api/v1/labs/sessions/{id}", deps.LabSessions.HandleGet)
	mux.HandleFunc("POST /api/v1/labs/sessions/{id}/apply", deps.LabSessions.HandleApply)
	mux.HandleFunc("POST /api/v1/labs/sessions/{id}/verify", deps.LabSessions.HandleVerify)
	mux.HandleFunc("DELETE /api/v1/labs/sessions/{id}", deps.LabSessions.HandleDelete)
	mux.HandleFunc("GET /api/v1/labs/sessions/{id}/terminal", deps.LabSessions.HandleTerminalWS)

	if deps.Scenarios != nil {
		mux.HandleFunc("GET /api/v1/scenarios", deps.Scenarios.HandleList)
		mux.HandleFunc("GET /api/v1/scenarios/attempts", deps.Scenarios.HandleAttempts)
		mux.HandleFunc("GET /api/v1/scenarios/{id}", deps.Scenarios.HandleGet)
		mux.HandleFunc("POST /api/v1/scenarios/{id}/start", deps.Scenarios.HandleStart)
		mux.HandleFunc("POST /api/v1/scenarios/{id}/grade", deps.Scenarios.HandleGrade)
	}

	mux.HandleFunc("GET /api/v1/studio/blueprints", deps.Studio.HandleBlueprints)
	mux.HandleFunc("POST /api/v1/studio/validate", deps.Studio.HandleValidate)
	mux.HandleFunc("GET /api/v1/studio/designs", deps.Studio.HandleListDesigns)
	mux.HandleFunc("POST /api/v1/studio/designs", deps.Studio.HandleSaveDesign)

	mux.HandleFunc("GET /api/v1/ai/providers", deps.AI.HandleProviders)
	mux.HandleFunc("POST /api/v1/ai/mentor", deps.AI.HandleMentor)
	mux.HandleFunc("POST /api/v1/ai/recommendations", deps.AI.HandleRecommendations)
	mux.HandleFunc("GET /api/v1/ai/audit", deps.AI.HandleAudit)

	mux.HandleFunc("GET /api/v1/exams/blueprints", deps.Exams.HandleBlueprints)
	mux.HandleFunc("POST /api/v1/exams/start", deps.Exams.HandleStart)
	mux.HandleFunc("POST /api/v1/exams/{id}/submit", deps.Exams.HandleSubmit)
	mux.HandleFunc("GET /api/v1/exams/attempts", deps.Exams.HandleAttempts)
	mux.HandleFunc("GET /api/v1/portfolio/{userId}", deps.Exams.HandlePortfolio)

	// Catch-all JSON Problem Details for unmatched routes.
	root := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, pattern := mux.Handler(r)
		if pattern == "" {
			problem.Write(w, r, problem.Detail{
				Type:   "https://kea.dev/problems/route-not-found",
				Title:  "Endpoint Not Found",
				Status: http.StatusNotFound,
				Detail: "No API endpoint matches " + r.Method + " " + r.URL.Path,
				Code:   "ROUTE_NOT_FOUND",
			})
			return
		}
		mux.ServeHTTP(w, r)
	})

	return recoverMiddleware(deps.Logger,
		securityHeadersMiddleware(
			corsMiddleware(deps.Config.AllowedOrigins,
				observability.Middleware(deps.Logger, deps.Metrics, root),
			),
		),
	)
}

func corsMiddleware(allowedOrigins []string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" && slices.Contains(allowedOrigins, origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Request-Id")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func securityHeadersMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}

func recoverMiddleware(logger *slog.Logger, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				if logger != nil {
					logger.ErrorContext(r.Context(), "http_panic", "panic", rec, "path", r.URL.Path)
				}
				problem.Write(w, r, problem.Detail{
					Type:   "https://kea.dev/problems/internal-error",
					Title:  "Internal Server Error",
					Status: http.StatusInternalServerError,
					Detail: "An unexpected internal server error occurred.",
					Code:   "INTERNAL_ERROR",
				})
			}
		}()
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
