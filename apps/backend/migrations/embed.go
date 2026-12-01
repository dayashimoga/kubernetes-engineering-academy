package migrations

import "embed"

// FS embeds forward-only SQL migrations compiled into the kea-api binary.
//
//go:embed *.sql
var FS embed.FS
