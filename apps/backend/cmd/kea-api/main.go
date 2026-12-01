package main

import (
	"context"
	"errors"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/ai"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/exams"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/labs"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/scenarios"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/studio"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/config"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/observability"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/server"
)

func main() {
	logger := observability.NewLogger()

	cfg, err := config.LoadFromEnv()
	if err != nil {
		logger.Error("config_load_failed", "error", err)
		os.Exit(1)
	}

	migrations, err := store.LoadMigrations()
	if err != nil {
		logger.Error("migrations_load_failed", "error", err)
		os.Exit(1)
	}

	currSvc, err := curriculum.LoadFromFile(cfg.CurriculumPath)
	if err != nil {
		logger.Error("curriculum_load_failed", "path", cfg.CurriculumPath, "error", err)
		os.Exit(1)
	}

	labSessions := labs.NewSessionsHandler(
		labs.NewLocalAgentDriver(cfg.LabAgentURL, cfg.LabAgentSecret),
		labs.NewRemoteProvisionerDriver(cfg.RemoteLabEnabled, cfg.RemoteProvisionerURL, cfg.LabAgentSecret),
	)
	scnSvc, err := scenarios.LoadFromFile(cfg.ScenariosPath, labSessions)
	if err != nil {
		logger.Error("scenarios_load_failed", "path", cfg.ScenariosPath, "error", err)
		os.Exit(1)
	}

	aiSvc := ai.NewService(currSvc, ai.ProviderConfig{
		OllamaURL:       os.Getenv("KEA_OLLAMA_URL"),
		OllamaModel:     os.Getenv("KEA_OLLAMA_MODEL"),
		OpenAIBaseURL:   os.Getenv("KEA_OPENAI_BASE_URL"),
		OpenAIAPIKey:    os.Getenv("KEA_OPENAI_API_KEY"),
		GeminiAPIKey:    os.Getenv("KEA_GEMINI_API_KEY"),
		AnthropicAPIKey: os.Getenv("KEA_ANTHROPIC_API_KEY"),
	})

	studioSvc := studio.NewService()
	repo := store.NewMemoryRepository()
	examsSvc := exams.NewService(currSvc, repo, scnSvc, studioSvc)
	handler := server.New(server.Dependencies{
		Config:      cfg,
		Logger:      logger,
		Metrics:     observability.NewMetrics(),
		Repo:        repo,
		Curriculum:  currSvc,
		LabSessions: labSessions,
		Scenarios:   scnSvc,
		Studio:      studioSvc,
		AI:          aiSvc,
		Exams:       examsSvc,
	})

	srv := &http.Server{
		Addr:              cfg.ListenAddr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		currVer, k8sVer := currSvc.Version()
		logger.Info("kea_api_listening",
			"addr", cfg.ListenAddr,
			"curriculum_version", currVer,
			"kubernetes_version", k8sVer,
			"embedded_migrations", len(migrations),
		)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("server_listen_failed", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("server_shutdown_failed", "error", err)
		os.Exit(1)
	}
	logger.Info("kea_api_stopped")
}
