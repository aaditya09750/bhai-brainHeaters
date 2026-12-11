# Agent Flow & Specialist Delegation

## Execution Lifecycle (`POST /api/bhai`)

1. Request validated via Zod and checked against sliding-window rate limit.
2. User message persisted to `Conversation`.
3. `routeUserQuery` classifies intent (`ATKT_RECOVERY`, `UNIVERSITY_RULES`, `QBANK_GENERATION`, `CONCEPT_DOUBT`, `WEAK_TOPICS`, `ARTIFACT_LOOKUP`, `STUDY_PLANNING`, `PROGRESS_CHECK`, `GENERAL_STUDY`) and selects tools/specialists.
4. Read-only tools execute concurrently via `Promise.allSettled`, emitting live `tool_status` SSE frames (`waiting` → `running` → `completed`).
5. Specialist handlers execute when routed (`Uzi` for university rules, `Kabir` for QBank generation/reuse, `Lilic` for concept breakdowns), emitting `specialist_handoff` events.
6. Compact evidence packet passes to `generateWithProviderFallback` (`OpenRouter` → `Groq` → `Mock`), streaming `text_delta` frames.
7. `validateResponseAgainstEvidence` checks numeric claims and emits `evidence` (`Based on your data`) + validated `action_cards`.
8. Final `AgentTrace` row and `ChatMessage` persist in PostgreSQL and stream the `trace` summary frame.
