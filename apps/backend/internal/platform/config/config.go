package config

import (
	"fmt"
	"os"
	"strings"
	"time"
)

// Config defines runtime configuration loaded from environment variables.
type Config struct {
	ListenAddr       string
	CurriculumPath   string
	ScenariosPath    string
	DatabaseURL      string
	RedisURL         string
	LabAgentURL          string
	LabAgentSecret       string
	RemoteProvisionerURL string
	RemoteLabEnabled     bool
	AllowedOrigins   []string
	ShutdownTimeout  time.Duration
	PodmanMaxGB      int64
}

// LoadFromEnv loads configuration using documented defaults when optional
// environment variables are omitted.
func LoadFromEnv() (Config, error) {
	cfg := Config{
		ListenAddr:           envOrDefault("KEA_LISTEN_ADDR", "127.0.0.1:8080"),
		CurriculumPath:       envOrDefault("KEA_CURRICULUM_PATH", "../../content/curriculum/v1/bundle.json"),
		ScenariosPath:        envOrDefault("KEA_SCENARIOS_PATH", "../../content/scenarios/catalog.json"),
		DatabaseURL:          strings.TrimSpace(os.Getenv("KEA_DATABASE_URL")),
		RedisURL:       strings.TrimSpace(os.Getenv("KEA_REDIS_URL")),
		LabAgentURL:          envOrDefault("KEA_LAB_AGENT_URL", "http://127.0.0.1:8090"),
		LabAgentSecret:       strings.TrimSpace(os.Getenv("KEA_LAB_AGENT_SECRET")),
		RemoteProvisionerURL: strings.TrimSpace(os.Getenv("KEA_REMOTE_PROVISIONER_URL")),
		AllowedOrigins:       splitCSV(envOrDefault("KEA_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173")),
		ShutdownTimeout: 10 * time.Second,
		PodmanMaxGB:     30,
	}

	if strings.EqualFold(strings.TrimSpace(os.Getenv("KEA_REMOTE_LAB_ENABLED")), "true") {
		cfg.RemoteLabEnabled = true
	}

	if rawTimeout := strings.TrimSpace(os.Getenv("KEA_SHUTDOWN_TIMEOUT")); rawTimeout != "" {
		parsed, err := time.ParseDuration(rawTimeout)
		if err != nil || parsed <= 0 {
			return Config{}, fmt.Errorf("invalid KEA_SHUTDOWN_TIMEOUT %q: must be a positive duration", rawTimeout)
		}
		cfg.ShutdownTimeout = parsed
	}

	if cfg.ListenAddr == "" {
		return Config{}, fmt.Errorf("KEA_LISTEN_ADDR must not be empty")
	}
	return cfg, nil
}

func envOrDefault(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func splitCSV(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}
