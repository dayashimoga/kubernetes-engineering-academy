# ADR-003: Windows 11 Podman 30 GB Cap, VM/Cluster Isolation & Zero Silent Simulation Fallback

- **Status**: Accepted
- **Date**: 2026-12-01
- **Context**: Local Windows 11 environments run Podman with a strict 30 GB storage budget, while security scenarios and untrusted YAML require stronger isolation than Kubernetes Namespaces alone.
- **Decision**: (1) Enforce preflight disk checks, shared `kindest/node` base images, and 30-min idle TTL teardown for local `kind` labs; (2) route heavy/untrusted scenarios to isolated remote microVM/ephemeral clusters; (3) never silently substitute simulated output when real cluster provisioning fails.
- **Consequences**: Honest engineering feedback, predictable disk usage on developer laptops, and defense-in-depth against container escapes.
