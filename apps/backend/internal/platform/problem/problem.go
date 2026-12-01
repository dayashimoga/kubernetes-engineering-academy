package problem

import (
	"encoding/json"
	"net/http"
)

const ContentType = "application/problem+json; charset=utf-8"

// Detail implements RFC 9457 Problem Details for HTTP APIs.
type Detail struct {
	Type        string         `json:"type"`
	Title       string         `json:"title"`
	Status      int            `json:"status"`
	Detail      string         `json:"detail"`
	Instance    string         `json:"instance,omitempty"`
	Code        string         `json:"code,omitempty"`
	Remediation string         `json:"remediation,omitempty"`
	Extensions  map[string]any `json:"extensions,omitempty"`
}

// Write serializes an RFC 9457 Problem Details response.
func Write(w http.ResponseWriter, r *http.Request, p Detail) {
	if p.Status == 0 {
		p.Status = http.StatusInternalServerError
	}
	if p.Type == "" {
		p.Type = "about:blank"
	}
	if p.Title == "" {
		p.Title = http.StatusText(p.Status)
	}
	if p.Instance == "" && r != nil {
		p.Instance = r.URL.Path
	}

	w.Header().Set("Content-Type", ContentType)
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(p.Status)
	_ = json.NewEncoder(w).Encode(p)
}
