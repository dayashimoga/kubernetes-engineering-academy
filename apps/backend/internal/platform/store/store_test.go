package store

import (
	"context"
	"strings"
	"testing"
)

func TestLoadMigrations(t *testing.T) {
	migrations, err := LoadMigrations()
	if err != nil {
		t.Fatalf("load migrations: %v", err)
	}
	if len(migrations) == 0 || migrations[0].Version != "0001_initial_schema.sql" {
		t.Fatalf("unexpected migrations: %+v", migrations)
	}
	requiredTables := []string{
		"users",
		"curriculum_versions",
		"lesson_progress",
		"skill_mastery",
		"lab_sessions",
		"scenario_attempts",
		"architecture_designs",
		"exam_attempts",
		"ai_audit_logs",
	}
	for _, tbl := range requiredTables {
		if !strings.Contains(migrations[0].SQL, "CREATE TABLE IF NOT EXISTS "+tbl) {
			t.Fatalf("migration missing table %s", tbl)
		}
	}
}

func TestMemoryRepositoryIdempotentProgress(t *testing.T) {
	repo := NewMemoryRepository()
	ctx := context.Background()

	if err := repo.Ping(ctx); err != nil {
		t.Fatalf("ping failed: %v", err)
	}

	rec1, dedup1, err := repo.UpsertProgressEvent(ctx, ProgressRecord{
		UserID:            "learner-1",
		LessonID:          "l0-linux-namespaces",
		CurriculumVersion: "1.0.0",
		Mode:              "guided",
		Status:            "completed",
		Score:             100,
		ClientEventID:     "evt-abc",
	})
	if err != nil || dedup1 {
		t.Fatalf("first upsert failed: err=%v dedup=%v", err, dedup1)
	}
	if rec1.CompletedAt == nil {
		t.Fatal("expected CompletedAt timestamp when status=completed")
	}

	// Duplicate clientEventID must deduplicate cleanly
	rec2, dedup2, err := repo.UpsertProgressEvent(ctx, ProgressRecord{
		UserID:            "learner-1",
		LessonID:          "l0-linux-namespaces",
		CurriculumVersion: "1.0.0",
		Mode:              "challenge",
		Status:            "in_progress",
		Score:             20,
		ClientEventID:     "evt-abc",
	})
	if err != nil || !dedup2 {
		t.Fatalf("expected deduplication on duplicate clientEventId, got err=%v dedup=%v", err, dedup2)
	}
	if rec2.Status != "completed" || rec2.Score != 100 {
		t.Fatalf("deduplicated record mutated unexpectedly: %+v", rec2)
	}

	list, err := repo.ListProgress(ctx, "learner-1")
	if err != nil || len(list) != 1 {
		t.Fatalf("expected 1 progress record, got len=%d err=%v", len(list), err)
	}

	canceledCtx, cancel := context.WithCancel(ctx)
	cancel()
	if err := repo.Ping(canceledCtx); err == nil {
		t.Fatal("expected error for canceled context")
	}
}
