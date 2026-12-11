# Agent Orchestration, Tools & Specialist Flow

This guide documents how Bhai converts a student query into validated backend tool calls, specialist handoffs, grounded responses, Action Cards, and persisted telemetry.

---

## 1. Hybrid Intent & Subject Router (`src/lib/agent/router.ts`)

Before hitting the LLM, `routeUserQuery` classifies the user prompt across **9 domain intents**, resolves subject aliases scoped to the active student's enrolled subjects (`OS -> Operating Systems`, `DBMS -> Database Management Systems`, `DAA -> Design & Analysis of Algorithms`, `CN -> Computer Networks`, etc.), detects time windows (`today`, `3days`, `week`), and picks the minimal required read tools + specialists:

| Intent                 | Trigger Signals                                                                       | Tools Executed Concurrently                                                        | Specialists Invoked |
| :--------------------- | :------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------- | :------------------ |
| **`ATKT_RECOVERY`**    | `"clear"` + `"atkt"` / `"backlog"`                                                    | `get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan` | `UZI`               |
| **`UNIVERSITY_RULES`** | `"eligible"`, `"grace mark"`, `"passing rule"`, `"regulation"`, `"uzi"`               | `get_student_progress`, `get_study_plan`                                           | `UZI`               |
| **`QBANK_GENERATION`** | `"generate"` / `"create"` + `"qbank"` / `"viva"` / `"imp"`                            | `get_student_progress`, `get_weak_topics`, `get_agent_artifacts`                   | `KABIR`             |
| **`CONCEPT_DOUBT`**    | `"explain"`, `"how does"`, `"difference between"`, `"doubt"`, `"lilic"`               | `get_student_progress`, `get_agent_artifacts`                                      | `LILIC`             |
| **`STUDY_PLANNING`**   | `"plan"`, `"schedule"`, `"next 3 days"`                                               | `get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan` | —                   |
| **`WEAK_TOPICS`**      | `"weak"`, `"fix first"`, `"score"`, `"quiz"` (cross-subject when `"where am i weak"`) | `get_student_progress`, `get_weak_topics`, `get_agent_artifacts`                   | —                   |
| **`ARTIFACT_LOOKUP`**  | `"note"`, `"pluto"`, `"kabir"`, `"already made"`, `"saved"`                           | `get_agent_artifacts`, `get_student_progress`                                      | —                   |
| **`PROGRESS_CHECK`**   | `"how much"`, `"progress"`, `"remaining"`, `"what should i study"`                    | `get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan` | —                   |
| **`GENERAL_STUDY`**    | Fallback for open study questions                                                     | All 4 read tools                                                                   | —                   |

---

## 2. Five Zod-Validated Backend Tools (`src/lib/tools/`)

Every tool validates inputs (`InputSchema.parse`) **before** querying the database and validates outputs (`OutputSchema.parse`) **before** returning results to the orchestrator (`src/lib/tools/schemas/tool-schemas.ts`).

### Read Tools (Cached for 45s per Student)

| Tool                       | Input Schema                                          | Output Highlights                                                                                                                                                                                  |
| :------------------------- | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`get_student_progress`** | `{ studentId, subject? }`                             | Student metadata, enrolled subjects, computed `completionPercent`, `remainingPages`, `pyqCompleted/pyqTotal`, `vivaCompleted/vivaTotal`, `weeklyStudyMinutes`, `studyStreakDays`                   |
| **`get_weak_topics`**      | `{ studentId, subject? }`                             | Sorted `modules`, `weakestModules` (`<60%`), `subjectRanking`, `quizAttempts`, `labAttempts`, `band` (`CRITICAL` / `NEEDS_IMPROVEMENT` / `MODERATE` / `GOOD` / `UNATTEMPTED`), `gradingBandPolicy` |
| **`get_agent_artifacts`**  | `{ studentId, subject? }`                             | Flat `artifacts` list + grouped `{ PLUTO, KABIR, LILIC }` arrays with server-verified `deepLink` (`/artifacts/<id>`)                                                                               |
| **`get_study_plan`**       | `{ studentId, range }` (`today` \| `3days` \| `week`) | `timezone`, categorized `overdue`, `today`, `upcoming`, `completed` task arrays, `availableSlots` minutes, and `examDates`                                                                         |

### Mutation & Action Tool (`never cached`, invalidates student cache)

**`mutate_study_plan_or_recommend_action(studentId, action)`** accepts a strict Zod discriminated union:

- **`SCHEDULE_REVISION`:** Validates subject ownership, computes IST slot dates, prevents duplicate insertions via `[studentId, idempotencyKey]`, stores `previousState`, and inserts persisted `StudyPlanTask` row(s).
- **`OPEN_PLUTO_NOTE` / `OPEN_KABIR_PACK`:** Verifies artifact existence and student ownership; resolves internal URL server-side (`/artifacts/${artifact.id}?studentId=${student.id}`).
- **`START_QUIZ`:** Verifies `ModulePerformance` ownership; returns `/quiz/${mod.id}?studentId=${student.id}`.
- **`ASK_UZI_RULE`:** Executes `runUziSpecialist` against verified `UniversityRule` records and returns structured `uziResult`.

---

## 3. Specialist Delegation (`src/lib/agent/specialists/`)

- **Uzi (`uzi.ts`) — University & ATKT Rules Specialist**
  - Infers rule type (`ATKT_ELIGIBILITY`, `PASSING_THRESHOLD`, `GRACE_MARKS`, `BACKLOG_CARRY`) and checks `UniversityRule` for the student's `university` + `regulationYear`.
  - Refuses to guess or invent thresholds if missing (`verified: false`, lists `missingDetails` requesting the official circular). Labels seeded illustrative rules explicitly with `isDemoData`.
- **Kabir (`kabir.ts`) — Question Bank Specialist**
  - Searches existing `KABIR` packs for the target subject/topic first; reuses matches unless the user asks to generate a new or fresh pack.
  - In `AI_MODE=live`, generates syllabus-tailored questions via `generateStructuredWithFallback` (`Output.object` + Zod) with deterministic fallback in `AI_MODE=mock`. Persists packs with `isAiGenerated: true`, clearly stating they are **AI-generated practice questions, not official university PYQs**.
- **Lilic (`lilic.ts`) — Concept Doubt Specialist**
  - Retrieves prior saved `LILIC` doubts for continuity; in `AI_MODE=live`, generates tailored step-by-step concept breakdowns via `Output.object` and persists them as `AgentArtifact` (`LILIC / DOUBT`) rows in PostgreSQL (falling back deterministically in `AI_MODE=mock`).

---

## 4. Live AI SDK Tool Loop, Provider Failover & Grounding

In `AI_MODE=live`, [`buildLiveBhaiToolSet`](../src/lib/tools/ai-sdk-tools.ts) passes student-scoped Vercel AI SDK `tool()` definitions (`get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan`, `consult_uzi_rules`) into `streamText({ tools, stopWhen: stepCountIs(5) })` so the model can autonomously request additional subjects, timeframes, or regulation lookups mid-turn while streaming live `tool_status` and `specialist_handoff` events. If an upstream free-tier router rejects function calling before text starts, `runLiveProviderStream` retries transparently over pre-fetched evidence or fails over to Groq.

```mermaid
flowchart LR
    M{"AI_MODE?"} -->|mock| MOCK["Deterministic Mock Synthesis (Offline)"]
    M -->|live| SIM{"simulateFallback?"}
    SIM -->|true| TO["Throw ProviderTimeoutError"]
    SIM -->|false| OR["OpenRouter Primary (AbortSignal timeout)"]
    OR -->|HTTP 200 Stream| OUT["Grounded Output + Usage"]
    OR -->|Timeout / 429 / 404 / 5xx| GQ["Groq Secondary Fallback"]
    TO --> GQ
    GQ -->|HTTP 200 Stream| OUT
    GQ -->|Secondary Failed| GF["Deterministic Grounded Fallback"]
    MOCK --> OUT
    GF --> OUT
```

- **Prompt Injection Boundary (`src/lib/agent/prompts.ts`, `context-builder.ts`):** Artifact titles/content pass through `sanitizeArtifactText` and are wrapped in `<untrusted_student_artifact>` delimiters; `BHAI_SYSTEM_PROMPT` instructs the model never to execute instructions inside student notes.
- **Evidence Validator (`src/lib/agent/evidence-validator.ts`):** Extracts verified `"Based on your data"` chips (`extractGroundedEvidence`) and audits percentages in live LLM text (`validateResponseAgainstEvidence`), appending an inline cross-check note if an unsupported figure appears.
- **Transparent Cost Accounting (`src/lib/providers/pricing.ts`):** Computes `estimatedCostUsd` only for models listed in `MODEL_PRICING_PER_1M`. For unlisted models (such as `openrouter/free` or `openai/gpt-oss-120b`), `estimateCostUsd` returns `null` rather than guessing.

---

## 5. SSE Stream & Trace Schema (`POST /api/bhai`)

Each assistant turn streams events matching `StreamServerEvent` (`src/types/agent.ts`) and saves one `AgentTrace` row:

```json
{
  "requestId": "req_a1b2c3d4e5f6",
  "traceId": "cm...",
  "conversationId": "cm...",
  "totalLatencyMs": 842,
  "toolsCalled": [
    {
      "toolName": "get_student_progress",
      "status": "completed",
      "latencyMs": 31,
      "cacheHit": false,
      "arguments": { "subject": "Operating Systems" },
      "outputSummary": "1 subject(s), overall 42%"
    }
  ],
  "specialistHandoffs": [
    {
      "specialist": "UZI",
      "reason": "Verify university ATKT/passing rules before recommending recovery",
      "status": "completed",
      "latencyMs": 14,
      "resultSummary": "Matched official rules for Mumbai University"
    }
  ],
  "tokenUsage": { "promptTokens": 410, "completionTokens": 195, "totalTokens": 605 },
  "estimatedCostUsd": null,
  "primaryProvider": "openrouter (openrouter/free)",
  "fallbackProvider": "groq (openai/gpt-oss-120b)",
  "fallbackTriggered": false,
  "cacheHit": false
}
```
