# Security & Threat Model

**Document ID**: `KEA-SEC-001` | **Standard**: STRIDE + Kubernetes Security Baseline

---

## 1. Trust Boundaries

1. **TB-1 (Browser/App ↔ Backend API)**: Untrusted client inputs, CSRF/XSS vectors, WebSocket terminal hijacking.
2. **TB-2 (Backend / Lab Agent ↔ Host OS / Podman)**: Container escape, host filesystem mount abuse, 30 GB disk exhaustion DoS.
3. **TB-3 (Learner Workload ↔ Cluster Control Plane)**: Untrusted YAML manifests, privilege escalation (`privileged: true`, `hostPID`, `hostPath`), cross-tenant lateral movement.
4. **TB-4 (Backend ↔ External AI Providers)**: Accidental leakage of kubeconfigs, private keys, or credentials in prompts.

---

## 2. STRIDE Threat Matrix & Mandatory Controls

| Threat | Target | Mitigation Control | Verification |
| --- | --- | --- | --- |
| **Spoofing / Hijacking** | Terminal WebSocket & API | Short-lived session JWTs, strict `Origin` check on WS upgrade, per-session ephemeral kubeconfigs | Auth & WS negative tests |
| **Tampering** | Curriculum / Lab Grader | Client never computes official lab pass; Go backend/agent verifies live Kubernetes API objects directly | API tamper E2E test |
| **Container / Host Escape** | Local & Remote Labs | **Never rely on Namespaces alone.** Isolate per-session inside dedicated `kind` / microVM boundary; block `hostPath` and `privileged` outside explicitly sandboxed remote CKS VMs | Pod Security Admission (`restricted`) + negative manifest tests |
| **Denial of Service** | Windows 11 Podman Disk (`<= 30 GB`) | Preflight disk check, max 1 active local `kind` cluster by default, idle 30-min TTL auto-delete, `LimitRange` + `ResourceQuota` | Quota & TTL reaper tests |
| **Information Disclosure** | AI Mentor & Logs | Regex + entropy secret redactor strips tokens/certs/kubeconfigs pre-LLM; structured logs scrub `Authorization` headers | Redaction unit test suite |
| **Supply Chain** | Dependencies & CI/CD | Pin GitHub Actions to commit SHAs, generate CycloneDX/SPDX SBOMs, SHA-256 artifact checksums, `gosec` + `npm audit` | CI security gates (Stage 11) |
