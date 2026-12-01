package store

import (
	"context"
	"fmt"
	"io/fs"
	"sort"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/migrations"
)

// Migration represents an ordered SQL schema migration file.
type Migration struct {
	Version string
	SQL     string
}

// ProgressRecord tracks idempotent learner lesson completion state.
type ProgressRecord struct {
	UserID            string     `json:"userId"`
	LessonID          string     `json:"lessonId"`
	CurriculumVersion string     `json:"curriculumVersion"`
	Mode              string     `json:"mode"`
	Status            string     `json:"status"`
	Score             int        `json:"score"`
	ClientEventID     string     `json:"clientEventId,omitempty"`
	CompletedAt       *time.Time `json:"completedAt,omitempty"`
	UpdatedAt         time.Time  `json:"updatedAt"`
}

// ProgressRepository abstracts persistence across PostgreSQL and isolated test stores.
type ProgressRepository interface {
	Ping(ctx context.Context) error
	ListProgress(ctx context.Context, userID string) ([]ProgressRecord, error)
	UpsertProgressEvent(ctx context.Context, rec ProgressRecord) (ProgressRecord, bool, error)
}

// LoadMigrations reads and sorts all embedded SQL migrations lexicographically.
func LoadMigrations() ([]Migration, error) {
	entries, err := fs.ReadDir(migrations.FS, ".")
	if err != nil {
		return nil, fmt.Errorf("read embedded migrations: %w", err)
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)

	out := make([]Migration, 0, len(names))
	for _, name := range names {
		raw, err := fs.ReadFile(migrations.FS, name)
		if err != nil {
			return nil, fmt.Errorf("read migration %s: %w", name, err)
		}
		out = append(out, Migration{
			Version: name,
			SQL:     string(raw),
		})
	}
	return out, nil
}

// MemoryRepository provides deterministic, concurrency-safe persistence for unit tests
// and single-node ephemeral usage when external PostgreSQL is not provisioned.
type MemoryRepository struct {
	mu      sync.RWMutex
	records map[string]map[string]ProgressRecord // userID -> lessonID -> record
	events  map[string]ProgressRecord            // userID + ":" + clientEventID -> record
}

// NewMemoryRepository initializes an empty MemoryRepository.
func NewMemoryRepository() *MemoryRepository {
	return &MemoryRepository{
		records: make(map[string]map[string]ProgressRecord),
		events:  make(map[string]ProgressRecord),
	}
}

// Ping verifies repository readiness.
func (m *MemoryRepository) Ping(ctx context.Context) error {
	if err := ctx.Err(); err != nil {
		return fmt.Errorf("store context canceled: %w", err)
	}
	return nil
}

// ListProgress returns all lesson progress records for a learner sorted by lesson ID.
func (m *MemoryRepository) ListProgress(ctx context.Context, userID string) ([]ProgressRecord, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	if userID == "" {
		return nil, fmt.Errorf("userID must not be empty")
	}

	m.mu.RLock()
	defer m.mu.RUnlock()

	userRecords := m.records[userID]
	out := make([]ProgressRecord, 0, len(userRecords))
	for _, rec := range userRecords {
		out = append(out, rec)
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].LessonID < out[j].LessonID
	})
	return out, nil
}

// UpsertProgressEvent persists a progress update idempotently using clientEventID.
// Returns (storedRecord, deduplicated, err).
func (m *MemoryRepository) UpsertProgressEvent(ctx context.Context, rec ProgressRecord) (ProgressRecord, bool, error) {
	if err := ctx.Err(); err != nil {
		return ProgressRecord{}, false, err
	}
	if rec.UserID == "" || rec.LessonID == "" {
		return ProgressRecord{}, false, fmt.Errorf("userId and lessonId are required")
	}

	m.mu.Lock()
	defer m.mu.Unlock()

	if rec.ClientEventID != "" {
		eventKey := rec.UserID + ":" + rec.ClientEventID
		if existing, seen := m.events[eventKey]; seen {
			return existing, true, nil
		}
	}

	now := time.Now().UTC()
	rec.UpdatedAt = now
	if rec.Status == "completed" && rec.CompletedAt == nil {
		rec.CompletedAt = &now
	}

	if _, ok := m.records[rec.UserID]; !ok {
		m.records[rec.UserID] = make(map[string]ProgressRecord)
	}
	m.records[rec.UserID][rec.LessonID] = rec
	if rec.ClientEventID != "" {
		m.events[rec.UserID+":"+rec.ClientEventID] = rec
	}
	return rec, false, nil
}
