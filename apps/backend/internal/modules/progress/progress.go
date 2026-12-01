package progress

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

// Handler serves learner progress reads and idempotent event sync endpoints.
type Handler struct {
	repo              store.ProgressRepository
	curriculumVersion string
}

// NewHandler constructs a progress API handler backed by a ProgressRepository.
func NewHandler(repo store.ProgressRepository, curriculumVersion string) *Handler {
	return &Handler{
		repo:              repo,
		curriculumVersion: curriculumVersion,
	}
}

type progressEventRequest struct {
	UserID        string `json:"userId"`
	LessonID      string `json:"lessonId"`
	Mode          string `json:"mode"`
	Status        string `json:"status"`
	Score         int    `json:"score"`
	ClientEventID string `json:"clientEventId"`
}

// HandleList handles GET /api/v1/progress?userId=...
func (h *Handler) HandleList(w http.ResponseWriter, r *http.Request) {
	userID := strings.TrimSpace(r.URL.Query().Get("userId"))
	if userID == "" {
		userID = "local-learner"
	}

	records, err := h.repo.ListProgress(r.Context(), userID)
	if err != nil {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/progress-read-failed",
			Title:  "Unable to Load Learner Progress",
			Status: http.StatusInternalServerError,
			Detail: err.Error(),
			Code:   "PROGRESS_READ_FAILED",
		})
		return
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]any{
		"userId":            userID,
		"curriculumVersion": h.curriculumVersion,
		"records":           records,
	})
}

// HandleEvent handles POST /api/v1/progress/events.
func (h *Handler) HandleEvent(w http.ResponseWriter, r *http.Request) {
	var req progressEventRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&req); err != nil {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/invalid-request-body",
			Title:  "Invalid Progress Event JSON",
			Status: http.StatusBadRequest,
			Detail: "Request body must be valid JSON.",
			Code:   "INVALID_JSON",
		})
		return
	}

	if req.UserID == "" {
		req.UserID = "local-learner"
	}
	if strings.TrimSpace(req.LessonID) == "" {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/validation-error",
			Title:  "Validation Error",
			Status: http.StatusUnprocessableEntity,
			Detail: "lessonId is required.",
			Code:   "MISSING_LESSON_ID",
		})
		return
	}
	if !isValidMode(req.Mode) {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/validation-error",
			Title:  "Validation Error",
			Status: http.StatusUnprocessableEntity,
			Detail: "mode must be one of: guided, explore, challenge.",
			Code:   "INVALID_MODE",
		})
		return
	}
	if !isValidStatus(req.Status) {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/validation-error",
			Title:  "Validation Error",
			Status: http.StatusUnprocessableEntity,
			Detail: "status must be one of: not_started, in_progress, completed.",
			Code:   "INVALID_STATUS",
		})
		return
	}
	if req.Score < 0 || req.Score > 100 {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/validation-error",
			Title:  "Validation Error",
			Status: http.StatusUnprocessableEntity,
			Detail: "score must be between 0 and 100.",
			Code:   "INVALID_SCORE",
		})
		return
	}

	saved, deduplicated, err := h.repo.UpsertProgressEvent(r.Context(), store.ProgressRecord{
		UserID:            req.UserID,
		LessonID:          req.LessonID,
		CurriculumVersion: h.curriculumVersion,
		Mode:              req.Mode,
		Status:            req.Status,
		Score:             req.Score,
		ClientEventID:     req.ClientEventID,
	})
	if err != nil {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/progress-write-failed",
			Title:  "Unable to Persist Progress Event",
			Status: http.StatusInternalServerError,
			Detail: err.Error(),
			Code:   "PROGRESS_WRITE_FAILED",
		})
		return
	}

	statusCode := http.StatusCreated
	if deduplicated {
		statusCode = http.StatusOK
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(map[string]any{
		"record":       saved,
		"deduplicated": deduplicated,
	})
}

func isValidMode(mode string) bool {
	return mode == "guided" || mode == "explore" || mode == "challenge"
}

func isValidStatus(status string) bool {
	return status == "not_started" || status == "in_progress" || status == "completed"
}
