---
name: ai-learning-mentor
description: Implements the provider-independent AI mentor gateway, context grounding, secret redaction, adaptive learning path recommendations, knowledge-gap detection, and cost/privacy guardrails. Use for AI learning features.
---

# AI Learning Mentor Architecture

## Workflow
1. Route all AI requests through a provider-independent Go gateway interface supporting local Ollama, OpenAI-compatible endpoints, Gemini/Anthropic adapters, and a deterministic rule/knowledge-graph mentor mode requiring zero paid API or GPU.
2. Redact tokens, kubeconfigs, private keys, and PII before any outbound prompt leaves the backend.
3. Ground responses in active lesson ID, learner mastery graph, and sanitized cluster diagnostics (`kubectl describe`/events/logs)—never fabricate cluster state.
4. Track token/cost budgets per session and allow users to inspect or disable external AI calls at any time.
