package curriculum

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
)

// Track summarizes a curriculum track and its prerequisite DAG edges.
type Track struct {
	ID            string   `json:"id"`
	Code          string   `json:"code"`
	Title         string   `json:"title"`
	Level         string   `json:"level"`
	Summary       string   `json:"summary"`
	CertDomains   []string `json:"certDomains"`
	Prerequisites []string `json:"prerequisites"`
	LessonIDs     []string `json:"lessonIds"`
}

// OfficialRef links curriculum material to official documentation.
type OfficialRef struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

// KnowledgeCheck represents an embedded lesson verification question.
type KnowledgeCheck struct {
	ID           string   `json:"id"`
	Prompt       string   `json:"prompt"`
	Options      []string `json:"options"`
	CorrectIndex int      `json:"correctIndex"`
	Explanation  string   `json:"explanation"`
}

// Lesson represents a complete lesson entry from the published curriculum bundle.
type Lesson struct {
	ID                string           `json:"id"`
	TrackID           string           `json:"trackId"`
	Title             string           `json:"title"`
	Subtitle          string           `json:"subtitle"`
	EstimatedMinutes  int              `json:"estimatedMinutes"`
	KubernetesVersion string           `json:"kubernetesVersion"`
	Prerequisites     []string         `json:"prerequisites"`
	CertDomains       []string         `json:"certDomains"`
	Commands          []string         `json:"commands"`
	Concepts          []string         `json:"concepts"`
	Checks            []KnowledgeCheck `json:"checks"`
	HasRealLab        bool             `json:"hasRealLab"`
	OfficialRefs      []OfficialRef    `json:"officialRefs"`
	Raw               map[string]any   `json:"-"`
}

// Bundle matches content/curriculum/v1/bundle.json.
type Bundle struct {
	SchemaVersion            string                     `json:"schemaVersion"`
	CurriculumVersion        string                     `json:"curriculumVersion"`
	DefaultKubernetesVersion string                     `json:"defaultKubernetesVersion"`
	Tracks                   []Track                    `json:"tracks"`
	Lessons                  map[string]json.RawMessage `json:"lessons"`
	ParsedLessons            map[string]Lesson          `json:"-"`
}

// Service serves curriculum metadata, full lessons, and fast indexed search.
type Service struct {
	bundle Bundle
}

// LoadFromFile loads and indexes a compiled curriculum bundle JSON file.
func LoadFromFile(path string) (*Service, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read curriculum bundle %s: %w", path, err)
	}
	return LoadFromBytes(raw)
}

// LoadFromBytes parses and validates a compiled curriculum bundle from JSON bytes.
func LoadFromBytes(raw []byte) (*Service, error) {
	var b Bundle
	if err := json.Unmarshal(raw, &b); err != nil {
		return nil, fmt.Errorf("parse curriculum bundle: %w", err)
	}
	if b.CurriculumVersion == "" || len(b.Tracks) == 0 {
		return nil, fmt.Errorf("curriculum bundle missing version or tracks")
	}

	b.ParsedLessons = make(map[string]Lesson, len(b.Lessons))
	for id, rawLesson := range b.Lessons {
		var l Lesson
		if err := json.Unmarshal(rawLesson, &l); err != nil {
			return nil, fmt.Errorf("parse lesson %s: %w", id, err)
		}
		b.ParsedLessons[id] = l
	}
	return &Service{bundle: b}, nil
}

// Version returns the active curriculum version and default Kubernetes version.
func (s *Service) Version() (string, string) {
	return s.bundle.CurriculumVersion, s.bundle.DefaultKubernetesVersion
}

// Tracks returns a shallow copy of all curriculum tracks in ordered DAG sequence.
func (s *Service) Tracks() []Track {
	out := make([]Track, len(s.bundle.Tracks))
	copy(out, s.bundle.Tracks)
	return out
}

// Lesson looks up a parsed lesson by ID.
func (s *Service) Lesson(id string) (Lesson, bool) {
	l, ok := s.bundle.ParsedLessons[id]
	return l, ok
}

// Lessons returns a shallow copy of all parsed lessons keyed by ID.
func (s *Service) Lessons() map[string]Lesson {
	out := make(map[string]Lesson, len(s.bundle.ParsedLessons))
	for k, v := range s.bundle.ParsedLessons {
		out[k] = v
	}
	return out
}

// HandleTracks handles GET /api/v1/curriculum/tracks.
func (s *Service) HandleTracks(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"schemaVersion":            s.bundle.SchemaVersion,
		"curriculumVersion":        s.bundle.CurriculumVersion,
		"defaultKubernetesVersion": s.bundle.DefaultKubernetesVersion,
		"tracks":                   s.bundle.Tracks,
	})
}

// HandleLessonByID handles GET /api/v1/curriculum/lessons/{id}.
func (s *Service) HandleLessonByID(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))
	rawLesson, ok := s.bundle.Lessons[id]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/lesson-not-found",
			Title:  "Lesson Not Found",
			Status: http.StatusNotFound,
			Detail: fmt.Sprintf("Lesson %q was not found in curriculum version %s.", id, s.bundle.CurriculumVersion),
			Code:   "LESSON_NOT_FOUND",
		})
		return
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(rawLesson)
}

// SearchResult represents a single matched curriculum item.
type SearchResult struct {
	Type    string `json:"type"`
	ID      string `json:"id"`
	Title   string `json:"title"`
	Summary string `json:"summary"`
	TrackID string `json:"trackId,omitempty"`
}

// HandleSearch handles GET /api/v1/search?q=...&type=...
func (s *Service) HandleSearch(w http.ResponseWriter, r *http.Request) {
	query := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	filterType := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("type")))

	results := make([]SearchResult, 0)
	if filterType == "" || filterType == "track" {
		for _, t := range s.bundle.Tracks {
			if query == "" ||
				strings.Contains(strings.ToLower(t.Title), query) ||
				strings.Contains(strings.ToLower(t.Summary), query) ||
				strings.Contains(strings.ToLower(t.Code), query) {
				results = append(results, SearchResult{
					Type:    "track",
					ID:      t.ID,
					Title:   t.Title,
					Summary: t.Summary,
				})
			}
		}
	}

	if filterType == "" || filterType == "lesson" || filterType == "command" || filterType == "concept" {
		for _, l := range s.bundle.ParsedLessons {
			haystack := strings.ToLower(strings.Join([]string{
				l.Title,
				l.Subtitle,
				strings.Join(l.Commands, " "),
				strings.Join(l.Concepts, " "),
			}, " "))
			if query == "" || strings.Contains(haystack, query) {
				results = append(results, SearchResult{
					Type:    "lesson",
					ID:      l.ID,
					Title:   l.Title,
					Summary: l.Subtitle,
					TrackID: l.TrackID,
				})
			}
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"query":   query,
		"count":   len(results),
		"results": results,
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
