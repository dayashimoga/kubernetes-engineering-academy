# ADR-004: Provider-Independent AI Mentor Gateway with Deterministic Fallback

- **Status**: Accepted
- **Date**: 2026-12-01
- **Context**: Learners must never require a paid LLM API key or local GPU to complete any part of KEA, while still supporting rich contextual AI mentoring when configured.
- **Decision**: Implement a Go AI gateway interface supporting Ollama, OpenAI-compatible, Gemini/Anthropic adapters, mandatory pre-outbound secret redaction, and a zero-dependency deterministic knowledge-graph rule mentor mode.
- **Consequences**: Zero vendor lock-in, full offline/free usability, and verifiable privacy/cost controls.
