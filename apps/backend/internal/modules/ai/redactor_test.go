package ai

import (
	"strings"
	"testing"
)

func TestRedactSecretsScrubsKubeconfigsKeysTokensAndPasswords(t *testing.T) {
	sample := `apiVersion: v1
kind: Config
clusters:
  - cluster:
      certificate-authority-data: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0t
users:
  - name: admin
    user:
      client-key-data: c2VjcmV0LWtleS1kYXRh
      token: super-secret-sa-token
Authorization: Bearer my.secret.token==
JWT: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTYifQ.sig123456
-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEAv12345
-----END RSA PRIVATE KEY-----
AWS=AKIAIOSFODNN7EXAMPLE OPENAI=sk-proj1234567890abcdef DSN=postgres://kea:superpass123@db.internal:5432/kea`

	redacted, count := RedactSecrets(sample)
	if count < 7 {
		t.Fatalf("expected >= 7 redactions, got %d\noutput:\n%s", count, redacted)
	}

	forbiddenSubstrings := []string{
		"LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0t",
		"c2VjcmV0LWtleS1kYXRh",
		"super-secret-sa-token",
		"my.secret.token==",
		"eyJhbGciOiJIUzI1NiIs",
		"MIIEowIBAAKCAQEAv12345",
		"AKIAIOSFODNN7EXAMPLE",
		"sk-proj1234567890abcdef",
		"superpass123",
	}
	for _, secret := range forbiddenSubstrings {
		if strings.Contains(redacted, secret) {
			t.Fatalf("secret %q leaked past RedactSecrets:\n%s", secret, redacted)
		}
	}

	clean, zeroCount := RedactSecrets("kubectl describe pod api-0 -n kea-lab shows OOMKilled exit 137")
	if zeroCount != 0 || !strings.Contains(clean, "OOMKilled") {
		t.Fatalf("expected clean diagnostic text untouched, got count=%d clean=%q", zeroCount, clean)
	}
}
