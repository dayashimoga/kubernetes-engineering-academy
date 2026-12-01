---
name: sre-observability
description: Covers Prometheus metrics, OpenTelemetry traces, structured logging, SLIs/SLOs/error budgets, HPA/VPA/KEDA autoscaling, chaos/DR drills, and incident response. Use when creating SRE modules, backend telemetry, or incident scenarios.
---

# SRE & Observability Practices

## Workflow
1. Instrument platform services with structured JSON logs, Prometheus `/metrics`, health/readiness endpoints (`/healthz`, `/readyz`), and correlation IDs.
2. Define SRE scenarios around measurable SLIs (availability, p95/p99 latency, saturation, error rate), PDBs (`PodDisruptionBudget`), topology spread constraints, and multi-AZ/DR recovery.
3. Validate autoscaling (`autoscaling/v2` HPA metrics, stabilization windows) and graceful degradation without cascading retry storms.
