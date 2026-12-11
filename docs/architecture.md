# Architecture Overview

Bhai is built as a modular monolith inside a single **Next.js App Router** application. Business rules, tool execution, database queries, LLM orchestration, and specialist delegation live cleanly in `src/lib/` while Route Handlers (`src/app/api/`) act solely as validated HTTP/SSE transport boundaries.

---

## 1. Layered System Design

1. **Presentation Layer (`src/app/`, `src/components/`, `src/hooks/`)**
   - Server Components load initial PostgreSQL persona state (`/`, `/quiz/[moduleId]`, `/artifacts/[id]`) with `force-dynamic`.
   - Client Components (`BhaiWorkspaceClient`, `ChatWorkspace`, `SnapshotPanel`, `MyStudyPlan`, `QuizRunnerClient`, `DeveloperTraceDrawer`) stream SSE updates and refresh snapshots atomically after mutations.
2. **API Boundary (`src/app/api/`)**
   - Every route parses request JSON/query parameters via Zod schemas before invoking domain code.
   - `POST /api/bhai` enforces sliding-window IP rate limiting (`35 req / 60s`) and emits newline-delimited SSE JSON frames.
   - `POST /api/actions` validates task lifecycle updates, quiz score submissions, and all 5 tool actions, invalidating the active student's cache on every write.
3. **Agentic Orchestration Layer (`src/lib/agent/`)**
   - `router.ts` classifies intent across 9 categories, resolves student-enrolled subjects/aliases, and picks read tools & specialists.
   - `orchestrator.ts` runs independent read tools concurrently via `Promise.all`, invokes specialists (`Uzi`, `Kabir`, `Lilic`), constructs a bounded prompt packet (`context-builder.ts`) with `<untrusted_student_artifact>` sanitization (`prompts.ts`), streams LLM tokens, validates numeric grounding (`evidence-validator.ts`), builds interactive Action Cards (`response-formatter.ts`), and writes an `AgentTrace` row.
4. **Tools, Cache & Provider Layer (`src/lib/tools/`, `src/lib/cache/`, `src/lib/providers/`)**
   - 5 explicitly allowlisted tools parse both inputs and outputs with Zod (`tool-schemas.ts`).
   - Read tools consult a 45-second per-student TTL cache (`ttl-cache.ts`) keyed strictly by `(studentId, toolName, stableArgs)`.
   - `fallback.ts` selects **OpenRouter -> Groq -> Grounded Fallback** (`AI_MODE=live`) or deterministic grounded synthesis (`AI_MODE=mock`).
5. **Data Layer (`src/lib/database/`, `prisma/`)**
   - Single Prisma Client singleton (`prisma.ts`) backed by student-scoped repository modules (`artifact.repo.ts`, `conversation.repo.ts`, `performance.repo.ts`, `plan.repo.ts`, `progress.repo.ts`, `rule.repo.ts`, `snapshot.repo.ts`, `student.repo.ts`, `trace.repo.ts`).

---

## 2. Runtime Interaction Sequence (Chat + Action Mutation)

```mermaid
sequenceDiagram
    actor Student
    participant UI as Workspace UI
    participant ChatAPI as POST /api/bhai
    participant Orch as Agent Orchestrator
    participant Cache as Student TTL Cache (45s)
    participant DB as PostgreSQL (Prisma)
    participant LLM as OpenRouter / Groq / Mock
    participant ActAPI as POST /api/actions

    Student->>UI: Clicks "How can I clear my ATKT in Operating Systems?"
    UI->>ChatAPI: { studentId, query, simulateFallback }
    ChatAPI->>Orch: orchestrateBhaiTurn()
    Orch-->>UI: SSE meta { conversationId, requestId }

    par Concurrent Read Tools
        Orch->>Cache: Check get_student_progress / weak_topics / artifacts / study_plan
        alt Cache Miss
            Cache->>DB: Scoped SELECT queries (studentId)
            DB-->>Orch: Zod-validated outputs
        else Cache Hit
            Cache-->>Orch: Cached telemetry (cacheHit: true)
        end
        Orch-->>UI: SSE tool_status (completed + latencyMs)
    end

    Orch->>DB: runUziSpecialist() -> UniversityRule lookup
    Orch-->>UI: SSE specialist_handoff (UZI)

    Orch->>LLM: generateWithProviderFallback(evidenceContext)
    LLM-->>UI: SSE text_delta stream

    Orch->>DB: Save ChatMessage + AgentTrace
    Orch-->>UI: SSE evidence + action_cards + trace

    Student->>UI: Clicks "+ Add 3-Day Plan to My Schedule"
    UI->>ActAPI: { studentId, actionType: "SCHEDULE_REVISION", idempotencyKey }
    ActAPI->>DB: Transactional upsert/insert + previousState
    ActAPI->>Cache: invalidateStudent(studentId)
    ActAPI-->>UI: Updated StudentSnapshotPayload
```

---

## 3. UI Design System & Reusable Primitives

The interface follows a cohesive dark editorial theme defined in `src/app/globals.css` (`#0d0d0d` ink canvas, `#141414` panel surfaces, `#242424` / `white/[0.06]` hairlines, `#f0875e` coral accent reserved for primary actions/progress, `#d4e16a` lime badges).

Shared components under `src/components/ui/` and `src/components/layout/`:

| Component       | Role                                                                       | Where Used                                                    |
| :-------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------ |
| `BhaiMark`      | Custom geometric star SVG brand emblem                                     | `TopBar`, `SubpageHeader`, `WorkspaceLoading`, `StateCard`    |
| `PanelCard`     | Consistent rounded-`22px` surface with subtle inset top highlight          | Workspace panels, `/quiz`, `/artifacts`, skeletons            |
| `PillTabs`      | Accessible horizontal tab switcher with item counts                        | Mobile Chat/Snapshot toggle & Right Snapshot tabs             |
| `StatTile`      | Icon badge + numeric KPI + sublabel display                                | Student Snapshot, Quiz telemetry rail, Artifact metadata rail |
| `SelectMenu`    | Custom accessible keyboard-navigable dropdown (replaces native `<select>`) | Focus Subject selector & mobile Persona Switcher              |
| `DrawerShell`   | Backdrop-blurred slide-over sheet with Escape/click-outside dismissal      | Conversation History & Developer Trace Drawer                 |
| `QuizOptionRow` | Letter-badged (`A`–`D`) option selector with post-submit review feedback   | `/quiz/[moduleId]` interactive 5-question drills              |
| `CopyButton`    | Clipboard helper with `aria-live` confirmation state                       | `/artifacts/[id]` markdown viewer                             |
| `StateCard`     | Branded recovery card for setup errors, missing ownership, and 404         | `(workspace)`, `/quiz`, `/artifacts`, `not-found.tsx`         |
| `SubpageHeader` | Compact navigation bar matching `TopBar`                                   | `/quiz/[moduleId]`, `/artifacts/[id]`, `not-found.tsx`        |

---

## 4. Proactive Autopilot Engine (`src/lib/autopilot/rules-engine.ts`)

Bhai Autopilot runs deterministically whenever a student snapshot loads or refreshes (`evaluateAutopilotInterventions`) — it **never claims background cron monitoring** and **never modifies PostgreSQL silently** without student approval:

- **Default Thresholds (`DEFAULT_AUTOPILOT_THRESHOLDS`):**
  - `urgentExamDays: 7` (flags upcoming exam when `completionPercent < 60%`)
  - `lowProgressPercent: 60`
  - `criticalScorePercent: 50` (flags weakest module and links matching saved Pluto/Kabir resource or 5-question quiz)
  - Detects overdue study tasks and proposes actionable `SCHEDULE_REVISION`, `OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, or `START_QUIZ` interventions.

---

## 5. Caching & Scalability Trade-Offs

- **Current Implementation:** `StudentTtlCache` (`src/lib/cache/ttl-cache.ts`) stores read-tool entries in memory for `CACHE_TTL_SECONDS` (`45s` default) scoped strictly by `studentId` to prevent cross-student data leaks.
- **Process-Local Limitation:** In multi-instance serverless or multi-container deployments, in-memory state stays local to each Node worker process. Swapping `StudentTtlCache`'s get/set/invalidate methods behind a Redis client provides shared cross-instance caching and atomic invalidation without changing any caller in `src/lib/tools/`.
