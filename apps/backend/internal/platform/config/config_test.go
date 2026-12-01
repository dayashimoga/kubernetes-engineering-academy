package config

import (
	"testing"
	"time"
)

func TestLoadFromEnvDefaultsAndOverrides(t *testing.T) {
	t.Setenv("KEA_LISTEN_ADDR", "")
	t.Setenv("KEA_REMOTE_LAB_ENABLED", "")
	t.Setenv("KEA_SHUTDOWN_TIMEOUT", "")

	cfg, err := LoadFromEnv()
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.ListenAddr != "127.0.0.1:8080" {
		t.Fatalf("expected default listen addr, got %s", cfg.ListenAddr)
	}
	if cfg.PodmanMaxGB != 30 {
		t.Fatalf("expected PodmanMaxGB=30, got %d", cfg.PodmanMaxGB)
	}
	if cfg.RemoteLabEnabled {
		t.Fatalf("expected RemoteLabEnabled=false by default")
	}

	t.Setenv("KEA_LISTEN_ADDR", "0.0.0.0:9090")
	t.Setenv("KEA_REMOTE_LAB_ENABLED", "true")
	t.Setenv("KEA_SHUTDOWN_TIMEOUT", "25s")
	t.Setenv("KEA_ALLOWED_ORIGINS", "https://kea.example, http://localhost:5173 ")

	cfg, err = LoadFromEnv()
	if err != nil {
		t.Fatalf("unexpected error on overrides: %v", err)
	}
	if cfg.ListenAddr != "0.0.0.0:9090" || !cfg.RemoteLabEnabled || cfg.ShutdownTimeout != 25*time.Second {
		t.Fatalf("unexpected overridden config: %+v", cfg)
	}
	if len(cfg.AllowedOrigins) != 2 || cfg.AllowedOrigins[0] != "https://kea.example" {
		t.Fatalf("unexpected allowed origins: %+v", cfg.AllowedOrigins)
	}
}

func TestLoadFromEnvInvalidTimeout(t *testing.T) {
	t.Setenv("KEA_SHUTDOWN_TIMEOUT", "-5s")
	if _, err := LoadFromEnv(); err == nil {
		t.Fatal("expected error for negative KEA_SHUTDOWN_TIMEOUT")
	}

	t.Setenv("KEA_SHUTDOWN_TIMEOUT", "not-a-duration")
	if _, err := LoadFromEnv(); err == nil {
		t.Fatal("expected error for invalid KEA_SHUTDOWN_TIMEOUT")
	}
}
