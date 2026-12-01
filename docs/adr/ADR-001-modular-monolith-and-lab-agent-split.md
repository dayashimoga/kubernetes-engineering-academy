# ADR-001: API-First Go Modular Monolith with Separate Lab Execution Plane

- **Status**: Accepted
- **Date**: 2026-12-01
- **Context**: KEA needs clean domain boundaries (curriculum, progress, labs, scenarios, architecture studio, AI mentor) without premature microservice operational overhead, while isolating untrusted/host Kubernetes lab execution.
- **Decision**: Build `apps/backend` as an API-first Go modular monolith (`/api/v1`) backed by PostgreSQL, Redis, and S3-compatible storage, and separate `apps/lab-agent` + Remote Isolated Provisioner as the Lab Execution Plane.
- **Consequences**: Fast local development, strict module interfaces, single-binary deployment, and strong host/cluster security separation.
