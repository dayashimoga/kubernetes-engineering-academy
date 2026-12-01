---
name: scenario-engineering
description: Designs realistic Kubernetes troubleshooting, incident response, security, DR, performance, and multi-cluster scenarios with deterministic fault injection and cluster-state grading. Use when authoring or validating scenarios.
---

# Scenario & Fault-Injection Engineering

## Workflow
1. Define explicit initial cluster state, deterministic fault injection manifests/scripts, symptom observability clues, and objective pass/fail grader assertions against real Kubernetes API objects.
2. Never grade by matching static text alone when cluster state, Pod readiness, HTTP reachability, DNS resolution, or RBAC behavior can be verified directly.
3. Include realistic distractor symptoms and post-resolution root-cause explanations linking back to curriculum concepts.
