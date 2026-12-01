package ai

import "regexp"

type redactionRule struct {
	name        string
	pattern     *regexp.Regexp
	replacement string
}

var redactionRules = []redactionRule{
	{
		name:        "pem_private_key",
		pattern:     regexp.MustCompile(`(?s)-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----.*?-----END [A-Z0-9 ]*PRIVATE KEY-----`),
		replacement: "[REDACTED:PRIVATE_KEY]",
	},
	{
		name:        "kubeconfig_cert_or_key_data",
		pattern:     regexp.MustCompile(`(?i)((?:^|\s)(?:client-certificate-data|client-key-data|certificate-authority-data|token|password)\s*[:=]\s*)\S+`),
		replacement: "${1}[REDACTED:KUBECONFIG_CREDENTIAL]",
	},
	{
		name:        "bearer_or_jwt",
		pattern:     regexp.MustCompile(`\b(?:Bearer\s+[A-Za-z0-9\-._~+/]+=*|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,})\b`),
		replacement: "[REDACTED:JWT_OR_TOKEN]",
	},
	{
		name:        "cloud_or_api_key",
		pattern:     regexp.MustCompile(`\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9\-_]{16,})\b`),
		replacement: "[REDACTED:API_KEY]",
	},
	{
		name:        "dsn_password",
		pattern:     regexp.MustCompile(`([a-zA-Z][a-zA-Z0-9+.-]*://[^:\s/]+:)([^@\s]+)(@)`),
		replacement: "${1}[REDACTED:PASSWORD]${3}",
	},
}

// RedactSecrets scrubs private keys, kubeconfig credentials, JWT/Bearer tokens, API keys,
// and DSN passwords before any text leaves the backend or enters telemetry logs.
func RedactSecrets(input string) (string, int) {
	if input == "" {
		return "", 0
	}
	count := 0
	out := input
	for _, rule := range redactionRules {
		matches := rule.pattern.FindAllStringIndex(out, -1)
		if len(matches) > 0 {
			count += len(matches)
			out = rule.pattern.ReplaceAllString(out, rule.replacement)
		}
	}
	return out, count
}
