package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/kinddriver"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/preflight"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/server"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))

	addr := envOrDefault("KEA_LAB_AGENT_ADDR", "127.0.0.1:8090")
	kubeDir := envOrDefault("KEA_KUBECONFIG_DIR", filepath.Join(os.TempDir(), "kea-lab-kubeconfigs"))
	allowedOrigins := strings.Split(envOrDefault("KEA_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"), ",")
	secret := strings.TrimSpace(os.Getenv("KEA_LAB_AGENT_SECRET"))

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	mgr := kinddriver.NewManager(preflight.ExecRunner{}, kubeDir)
	mgr.StartReaper(ctx, 1*time.Minute)

	rep := mgr.Preflight(ctx)
	logger.Info("kea_lab_agent_starting",
		"addr", addr,
		"podman_reachable", rep.PodmanReachable,
		"within_30gb_budget", rep.WithinBudget,
		"failure_code", rep.FailureCode,
	)

	srv := &http.Server{
		Addr:              addr,
		Handler:           server.New(mgr, server.Options{AllowedOrigins: allowedOrigins, AgentSecret: secret}),
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("lab_agent_listen_failed", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}

func envOrDefault(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
