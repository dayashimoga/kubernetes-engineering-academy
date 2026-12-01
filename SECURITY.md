# Security Policy

## Supported Versions

| Version | Status | Security Support |
| --- | --- | --- |
| `main` (pre-1.0) | Active development | Supported |

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

If you discover a security vulnerability—especially regarding lab sandbox/VM escape, Kubernetes RBAC privilege escalation, kubeconfig exposure, command injection in terminal/YAML workspaces, AI prompt/data leakage, or CI/CD supply-chain risks—please report it privately:

- **GitHub Security Advisories**: Use the repository's **Security → Advisories → Report a vulnerability** workflow once the remote repository is live.
- **Direct Contact**: Contact the maintainer (`dayanand.thammaiah@gmail.com`) with subject `[SECURITY][KEA] <short summary>`.

Include:
- Affected component and commit/version
- Clear reproduction steps or proof-of-concept
- Potential impact (confidentiality, integrity, availability, sandbox boundary)

We aim to acknowledge reports within 48 hours and provide a remediation timeline within 5 business days.

## Lab Security Boundary Principles

- **Namespace isolation alone is never sufficient** for untrusted multi-tenant workloads.
- Local labs run inside explicit user-owned Podman/kind ephemeral clusters with strict Pod Security Standards (`restricted` by default unless a security scenario explicitly teaches misconfiguration in an isolated disposable VM/cluster), resource quotas, and automated TTL teardown.
- Remote disposable labs use per-session isolated clusters/microVMs with egress controls, short-lived scoped tokens, and zero shared host mounts.
- Secrets are never logged, stored in client localStorage, or committed to Git.
