<div align="center">

<img src="public/icon.svg" alt="Bhai Logo" width="64" height="64" />

# BHAI: The agentic study orchestrator...

**Full-Stack AI Study Workspace · Real Tool Calling · Multi-Provider Failover · PostgreSQL Persistence**

_One central study orchestrator connecting Student Material Progress, Quizzes & Labs, Study Planner, Pluto Notes, Kabir QBanks, Lilic Concept Tutoring, and Uzi University Rules with live SSE streaming and database-backed Action Cards._

<p>
  <img src="https://img.shields.io/badge/Next.js-16.5_App_Router-0D0D0D?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
  <img src="https://img.shields.io/badge/TypeScript-5.9_Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/PostgreSQL-16_+_Prisma-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL and Prisma" />
  <img src="https://img.shields.io/badge/Zod-4.6_Validated-3068B7?style=for-the-badge&logo=zod&logoColor=white" alt="Zod Validation" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vercel_AI_SDK-v7-F0875E?style=for-the-badge&logo=vercel&logoColor=0D0D0D" alt="Vercel AI SDK v7" />
  <img src="https://img.shields.io/badge/Docker-Compose_Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/Verified-17_Unit_%C2%B7_5_DB_%C2%B7_18_Eval-5FD07A?style=for-the-badge&labelColor=141414" alt="Verification Suite" />
</p>

<p>
  <a href="#product-overview">Product Overview</a> &nbsp;|&nbsp;
  <a href="#seeded-student-personas">Personas</a> &nbsp;|&nbsp;
  <a href="#system-architecture">Architecture</a> &nbsp;|&nbsp;
  <a href="#backend-tools--specialists">Tools &amp; Specialists</a> &nbsp;|&nbsp;
  <a href="#api-reference">API Reference</a> &nbsp;|&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;|&nbsp;
  <a href="#verification--agent-evals">Verification</a> &nbsp;|&nbsp;
  <a href="#documentation-index">Docs</a>
</p>

</div>

---

## Product Overview

### Why Bhai Exists

Students preparing for engineering exams constantly jump across disconnected tools:

- **Study Materials** tracks pages read across BH Notes, PYQ sets, and VIVA IMP banks.
- **Quizzes & Labs** tracks module-level quiz/lab scores and unattempted topics.
- **Study Planner** tracks today's open study slots, overdue items, and approaching exam dates.
- **Pluto**, **Kabir**, **Lilic**, and **Uzi** each handle one isolated vertical (saved notes, practice question banks, concept doubts, and university ATKT/passing rules) without sharing student context.

When a student asks _"How can I clear my ATKT in Operating Systems?"_, a standalone chatbot gives generic tips without checking what notes were already generated, which modules are lagging, or what study slots remain before the exam. **Bhai** closes that loop by orchestrating tools, specialists, grounded answers, and persisted database actions in a single workspace.

### Generic Chatbot vs. Bhai

| Dimension                    | Generic AI Chatbot                              | Bhai — Agentic Study Orchestrator                                                          |
| :--------------------------- | :---------------------------------------------- | :----------------------------------------------------------------------------------------- |
| **Student Context**          | Guesses or asks the user to paste scores        | Queries real PostgreSQL progress, quizzes, artifacts, and overdue tasks                    |
| **Hallucination Guard**      | Invents study percentages or passing thresholds | Validates tool outputs with Zod & cross-checks claims (`Based on your data`)               |
| **Specialist Collaboration** | Single monolithic prompt                        | Routes visibly to **Uzi** (rules), **Kabir** (QBank reuse/creation), or **Lilic** (doubts) |
| **Resource Reuse**           | Regenerates notes from scratch                  | Finds existing Pluto notes & Kabir packs with validated internal deep links                |
| **Actionability**            | Static markdown suggestions                     | Interactive **Action Cards** that write tasks, quiz scores, and undo history to PostgreSQL |
| **Reliability**              | Fails if one API provider stalls                | Timeout-protected **OpenRouter -> Groq** failover plus zero-key **Demo Mock Mode**         |
| **Observability**            | Black box                                       | Per-turn **Developer Trace Drawer** with latencies, cache hits, tokens, and provider path  |

---

## Seeded Student Personas

Switch personas with **one click** in the top workspace header without touching any SQL script. Every metric in the chat and right-hand Snapshot panel is queried live from PostgreSQL for that isolated student ID.

| Persona            | Profile & University                                                       | Active Academic Situation                             | Seeded Highlights Verified via Tools                                                                                                                                                                                                                                      |
| :----------------- | :------------------------------------------------------------------------- | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Rohan Deshmukh** | Sem 5 · Computer Engineering · Mumbai University (`R-2019`)                | **ATKT At-Risk Student** (OS ATKT exam in **4 days**) | OS **42% complete** (**18 pages left** in Modules 3–4), **Deadlocks 30%** (Critical), **Memory Management 45%**, **Module 5 `null` (Unattempted)**, **0/3 PYQs**, saved **Pluto Note (Banker's Algorithm)**, **Kabir Deadlocks QBank**, **1 overdue task**, **5d streak** |
| **Priya Patel**    | Sem 6 · Information Technology · Gujarat Technological University (`2021`) | **Exam-Week Student** (3 exams within 2–7 days)       | Computer Networks, Software Engineering, Data Mining; incomplete PYQs & VIVA IMP prep; tight daily schedule with existing Pluto notes & Kabir packs                                                                                                                       |
| **Arjun Kulkarni** | Sem 4 · Computer Engineering · Savitribai Phule Pune University (`2019`)   | **Regular Student** (No active ATKT)                  | Mix of strong and weak modules across Design & Analysis of Algorithms & Microprocessors; demonstrates **Uzi's strict refusal** when official SPPU rule fixtures are absent                                                                                                |

---

## System Architecture

```mermaid
flowchart TD
    S["Student Persona Switcher (Rohan / Priya / Arjun)"] --> UI["Next.js App Router Workspace (/ · /quiz/[moduleId] · /artifacts/[id])"]
    UI -->|"POST /api/bhai (SSE Stream)"| ORCH["Central Agent Orchestrator"]
    UI -->|"POST /api/actions"| ACT["Idempotent Action & Mutation API"]
    UI -->|"GET /api/personas"| SNAP["Right Panel (Snapshot · Autopilot · My Plan)"]

    ORCH --> ROUTER["Hybrid Intent + Subject Alias Router (9 Intents)"]
    ROUTER -->|"Promise.all Concurrent Execution + 45s TTL Cache"| TOOLS["5 Zod-Validated Backend Tools"]
    ROUTER -->|"Conditional Delegation"| SPEC["Specialist Agent Handlers"]

    subgraph TOOLS_GRP ["Backend Tools (Strict Zod Input & Output Schemas)"]
        T1["get_student_progress"]
        T2["get_weak_topics"]
        T3["get_agent_artifacts"]
        T4["get_study_plan (Asia/Kolkata)"]
        T5["mutate_study_plan_or_recommend_action"]
    end
    TOOLS --- TOOLS_GRP

    subgraph SPEC_GRP ["Specialists"]
        U["Uzi · Verified University Rules"]
        K["Kabir · QBank Reuse & AI Practice Gen"]
        L["Lilic · Step-by-Step Concept Tutor"]
    end
    SPEC --- SPEC_GRP

    TOOLS_GRP --> REPO["Student-Scoped Prisma Repositories"]
    SPEC_GRP --> REPO
    ACT --> T5
    REPO --> PG[("PostgreSQL 16 (11 Normalized Tables)")]

    ORCH --> PROV["OpenRouter -> Groq Failover -> Deterministic Grounded Mock"]
    PROV --> EV["Evidence Validator + Grounded Action Card Builder"]
    EV -->|"SSE: tool_status · specialist_handoff · text_delta · evidence · action_cards · trace"| UI
    ORCH -->|"Persists Telemetry"| PG
```

### Technology Stack

| Layer               | Technologies & Versions (`package.json`)                                                                  | Purpose                                                                                         |
| :------------------ | :-------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| **Framework & UI**  | `Next.js 16.5.1` (App Router), `React 19.3.1`, `TypeScript 5.9.3` (`strict: true`), `Tailwind CSS 4.1.17` | Server Components, Route Handlers, Turbopack dev server, responsive dark `#0d0d0d` editorial UI |
| **Icons & Charts**  | `Lucide React 1.90.0`, `Recharts 3.11.3`, `clsx`, `tailwind-merge`                                        | Crisp iconography and 7-day persisted study analytics bars                                      |
| **Validation**      | `Zod 4.6.7`                                                                                               | Strict runtime parsing for API payloads, environment config, and all tool I/O boundaries        |
| **AI & Failover**   | `Vercel AI SDK 7.1.4` (`ai`), `@ai-sdk/openai-compatible`, `@ai-sdk/groq`                                 | OpenRouter primary streaming, Groq automatic failover, plus offline Deterministic Mock Mode     |
| **Database**        | `PostgreSQL 16`, `Prisma ORM 6.19.3`                                                                      | 11 normalized models, transactional mutations (`$transaction`), repeatable migrations & seeding |
| **Quality & Evals** | `Vitest 4.1.0`, `tsx 4.21.0`, `ESLint 9.39`, `Prettier 3.8.1`                                             | 17 unit tests, 5 DB integration tests, 18-scenario agent evaluator, unified `pnpm run verify`   |
| **Infrastructure**  | Multi-stage `Dockerfile`, `Docker Compose`, `GitHub Actions`                                              | One-command containerized deployment (`db` healthcheck + `migrate` + `app`) and automated CI    |

---

## Backend Tools & Specialists

### 5 Zod-Validated Backend Tools ([`src/lib/tools/`](src/lib/tools/))

Every tool validates **both** incoming arguments (`InputSchema`) and outgoing payloads (`OutputSchema`) using Zod before returning data to the orchestrator or API client.

1. **`get_student_progress(studentId, subject?)`** — Computes subject completion %, remaining BH Notes pages, PYQ/VIVA counts, weekly study hours vs. target, and consecutive study streak directly from PostgreSQL rows.
2. **`get_weak_topics(studentId, subject?)`** — Aggregates module quiz/lab scores into study priority bands (`CRITICAL` `<40%`, `NEEDS_IMPROVEMENT` `40–59%`, `MODERATE` `60–74%`, `GOOD` `>=75%`) and preserves `null` (`UNATTEMPTED`) rather than inventing `0%`.
3. **`get_agent_artifacts(studentId, subject?)`** — Looks up saved Pluto notes, Kabir QBanks/PYQ/VIVA packs, and Lilic doubts with validated internal deep links (`/artifacts/[id]`).
4. **`get_study_plan(studentId, range)`** — Computes `today`, `3days`, and `week` task buckets in `Asia/Kolkata`, dynamically flagging past-due `TODO`/`IN_PROGRESS` tasks as `OVERDUE` alongside remaining daily study slot minutes.
5. **`mutate_study_plan_or_recommend_action(studentId, action)`** — Uses a Zod discriminated union covering `SCHEDULE_REVISION`, `OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, `START_QUIZ`, and `ASK_UZI_RULE` with idempotency keys (`[studentId, idempotencyKey]`) and server-side ownership checks.

### 3 Specialist Agent Handlers ([`src/lib/agent/specialists/`](src/lib/agent/specialists/))

- **Uzi (`uzi.ts`) — University & ATKT Rules:** Queries `UniversityRule` records scoped to the student's university and regulation year. Clearly distinguishes illustrative `isDemoData` fixtures from official circulars and **refuses to fabricate passing or grace-mark thresholds** when rules are absent (e.g., SPPU for Arjun).
- **Kabir (`kabir.ts`) — QBank & PYQ Specialist:** Checks existing student artifacts first to avoid duplicate packs; when generating a new QBank in live mode, builds Zod-structured questions via `Output.object` (with deterministic fallback in mock mode) and saves to PostgreSQL marked `isAiGenerated: true`.
- **Lilic (`lilic.ts`) — Concept Doubt Tutor:** Delivers structured step-by-step explanations while referencing prior doubts, and persists new live concept breakdowns into PostgreSQL as `LILIC / DOUBT` artifacts.

### LLM Tool Calling, Two-Provider Failover & Mock Mode

In [`src/lib/providers/fallback.ts`](src/lib/providers/fallback.ts) and [`src/lib/tools/ai-sdk-tools.ts`](src/lib/tools/ai-sdk-tools.ts):

- **`AI_MODE=live`:** Runs multi-step Vercel AI SDK `tool()` calling (`streamText` + `stopWhen: stepCountIs(5)`) with student-scoped tools (`get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan`, `consult_uzi_rules`) on **OpenRouter** primary (`PRIMARY_MODEL`) wrapped with `AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS)`. Transient or tool-router failures (`ProviderTimeoutError`, `AbortError`, `TimeoutError`, `400`/`404`/`408`/`429`/`500`/`502`/`503`/`504`, `AI_NoOutputGeneratedError`) automatically trigger **Groq** fallback (`FALLBACK_MODEL`), degrading cleanly to grounded deterministic synthesis if both external APIs fail.
- **`AI_MODE=mock`:** Executes the exact same PostgreSQL queries, concurrent Zod tools, specialist handlers, 45s cache, and trace persistence offline with zero API keys required (`fallback.ts` enforces strict offline behavior in mock mode).
- **Developer Fallback Simulator:** Enabling **Dev -> Simulate Fallback** in the header throws an authentic primary timeout to test real failover telemetry end to end in the Trace Drawer.

---

## Frontend Workspace & Pages

Built with a custom reusable component system ([`src/components/ui/`](src/components/ui/)) without native `<select>` elements or generic card-in-card nesting:

- **Main Two-Column Workspace (`/`)** — [`src/app/(workspace)/page.tsx`](src/app/%28workspace%29/page.tsx)
  - **Left Column (Chat with Bhai):** Persona welcome header, subject selector (`SelectMenu`), **6 auto-filled starter prompts**, live SSE tool-step pills (`waiting` -> `running` -> `completed`/`failed`), specialist delegation banners, `"Based on your data"` evidence chips, copy/retry actions, and interactive **Action Cards**.
  - **Right Column (Student Snapshot & My Plan):** **Bhai Autopilot** proactive intervention banner (approval required before mutating tasks), student streak/hours `StatTile` strip, **Plan & Progress** / **Gaps & Stats** / **Saved Work** `PillTabs`, **My Study Plan** with persistent `Complete`, `Reschedule (+1d)`, `Undo`, and `Cancel`, plus 7-day study analytics (`Recharts`).
  - **Drawers:** Slide-over **Conversation History** drawer (create, continue, rename scoped to student) and **Developer Trace Drawer** (latency breakdown, per-tool arguments & summaries, specialist logs, provider failover reason, cache status, and non-fabricated cost lookup).
- **Interactive Practice Quiz (`/quiz/[moduleId]`)** — [`src/app/quiz/[moduleId]/page.tsx`](src/app/quiz/%5BmoduleId%5D/page.tsx)
  - 5-question diagnostic drill with `QuizOptionRow` (`A`–`D` keycaps), sticky completion `ProgressBar` & question jump map, post-submit rationales, `Retake Drill`, and persisted `quizScore` + 15-minute `StudySession` logging via PostgreSQL transaction.
- **Artifact Markdown Reader (`/artifacts/[id]`)** — [`src/app/artifacts/[id]/page.tsx`](src/app/artifacts/%5Bid%5D/page.tsx)
  - Ownership-verified editorial reader for Pluto Notes, Kabir QBanks/PYQs, and Lilic Doubts with `CopyButton`, sticky metadata rail, and clear `isAiGenerated` notice.
- **Resilient App Router States:** Branded setup card on DB errors, custom 404 recovery page ([`src/app/not-found.tsx`](src/app/not-found.tsx)), and matching dark skeleton `loading.tsx` routes.

---

## API Reference

| Method & Endpoint               | Request Validation                                                                                                   | Behavior & Guarantees                                                                                                                                                                                                                                             |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/bhai`                | `BhaiChatRequestSchema` (`studentId`, `query`, optional `conversationId`, `selectedSubjectName`, `simulateFallback`) | Sliding-window rate limited (`35 req/min`), runs hybrid router + concurrent tools + specialist handoffs + LLM streaming; returns `text/event-stream` (`meta`, `tool_status`, `specialist_handoff`, `text_delta`, `evidence`, `action_cards`, `trace`, `error`)    |
| `POST /api/actions`             | `TaskLifecycleSchema`, `QuizAttemptSchema`, or `ToolActionRequestSchema` (`MutateActionUnionSchema`)                 | Executes `SCHEDULE_REVISION`, `OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, `START_QUIZ`, `ASK_UZI_RULE`, `SUBMIT_QUIZ_ATTEMPT`, `COMPLETE_TASK`, `REOPEN_TASK`, `RESCHEDULE_TASK`, `CANCEL_TASK`, or `UNDO_TASK`; invalidates student cache and returns updated snapshot |
| `GET /api/personas`             | `?student=<id-or-slug>`                                                                                              | Lists all seeded personas and loads the active student's full `StudentSnapshotPayload`                                                                                                                                                                            |
| `GET /api/conversations`        | `?studentId=<id-or-slug>`                                                                                            | Lists conversations scoped strictly to the requested student                                                                                                                                                                                                      |
| `POST /api/conversations`       | `CreateConversationSchema`                                                                                           | Creates a new scoped conversation                                                                                                                                                                                                                                 |
| `GET /api/conversations/[id]`   | `?studentId=<id-or-slug>`                                                                                            | Returns scoped chat messages joined with persisted `AgentTrace` telemetry                                                                                                                                                                                         |
| `PATCH /api/conversations/[id]` | `RenameSchema` (`studentId`, `title`)                                                                                | Updates conversation title only if owned by `studentId`                                                                                                                                                                                                           |
| `GET /api/health`               | —                                                                                                                    | Executes `SELECT 1` on PostgreSQL and reports `{ ok, db, aiMode, timestamp }` (`503` if unreachable)                                                                                                                                                              |

---

## Quick Start

### Option A: One-Command Docker Compose

Starts PostgreSQL 16, waits for database healthcheck, applies Prisma migrations + idempotent seeding, and launches the Next.js production server at **http://localhost:3000**:

```bash
git clone https://github.com/aaditya09750/bhai-brainHeaters.git
cd bhai-brainHeaters
cp .env.example .env
docker compose up --build
```

For hot-reloading container development, use `docker compose -f docker-compose.yml -f docker-compose.dev.yml up`.

### Option B: Local Development (`pnpm` + Local PostgreSQL or Neon)

```powershell
# 1. Configure environment (keep AI_MODE=mock for zero-key usage, or add OpenRouter/Groq keys for live mode)
cp .env.example .env

# 2. Optional: start PostgreSQL container locally (skip if using cloud Neon DATABASE_URL + DIRECT_URL)
docker compose -f docker-compose.dev.yml up -d db

# 3. Install packages, generate Prisma client, run migrations, and seed 3 personas
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 4. Launch Next.js Turbopack dev server
pnpm run dev:turbo
```

Open **http://localhost:3000** in your browser.

---

## Environment Variables

All credentials stay strictly server-side (`NEXT_PUBLIC_*` contains only UI toggles and the app name). See [`.env.example`](.env.example) and [`src/lib/config/env.ts`](src/lib/config/env.ts).

| Variable                    | Default / Example                                        | Required  | Description                                                                                   |
| :-------------------------- | :------------------------------------------------------- | :-------- | :-------------------------------------------------------------------------------------------- |
| `DATABASE_URL`              | `postgresql://bhai:bhai_password@localhost:5432/bhai_db` | Yes       | Runtime PostgreSQL / Neon pooled connection string                                            |
| `DIRECT_URL`                | `postgresql://bhai:bhai_password@localhost:5432/bhai_db` | Yes       | Direct non-pooler PostgreSQL URL used by Prisma migrations                                    |
| `AI_MODE`                   | `mock` \| `live`                                         | Yes       | `mock` runs offline deterministic synthesis over real DB/tools; `live` uses OpenRouter + Groq |
| `PRIMARY_PROVIDER`          | `openrouter`                                             | Live mode | Primary streaming LLM adapter                                                                 |
| `PRIMARY_MODEL`             | `openrouter/free` (or `google/gemini-2.0-flash-001`)     | Live mode | Model ID sent to OpenRouter Chat Completions API                                              |
| `OPENROUTER_API_KEY`        | —                                                        | Live mode | Server-only OpenRouter secret key                                                             |
| `FALLBACK_PROVIDER`         | `groq`                                                   | Live mode | Secondary failover LLM adapter                                                                |
| `FALLBACK_MODEL`            | `llama-3.3-70b-versatile` (or `openai/gpt-oss-120b`)     | Live mode | Model ID enabled on your Groq console project                                                 |
| `GROQ_API_KEY`              | —                                                        | Live mode | Server-only Groq secret key                                                                   |
| `AI_REQUEST_TIMEOUT_MS`     | `20000`                                                  | No        | `AbortSignal` request timeout before automatic failover                                       |
| `STUDENT_TIMEZONE`          | `Asia/Kolkata`                                           | No        | IANA timezone used to compute today/3days/week plan windows                                   |
| `ENABLE_FALLBACK_SIMULATOR` | `true` \| `false`                                        | No        | Allows header **Simulate Fallback** toggle (`false` in strict prod)                           |
| `ENABLE_TRACE_DRAWER`       | `true` \| `false`                                        | No        | Controls developer trace drawer availability                                                  |
| `ENABLE_AGENT_CACHE`        | `true` \| `false`                                        | No        | Enables 45s process-local student-scoped read cache                                           |
| `CACHE_TTL_SECONDS`         | `45`                                                     | No        | Cache TTL bounds (`5`–`300` seconds)                                                          |

---

## Verification & Agent Evals

Stop any running dev server before running production builds so `.next/` is not locked, then execute the unified cross-platform verification script:

```powershell
pnpm run verify
```

`pnpm run verify` runs [`scripts/verify.ts`](scripts/verify.ts) across all **7 gates** sequentially (works natively on Windows PowerShell/CMD and Linux/macOS):

| Step  | Script                                    | Coverage Verified                                                                                                                                                                                                                                                                     |
| :---- | :---------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1** | `pnpm format`                             | Prettier formatting across TS, TSX, CSS, Prisma, YAML, and Markdown                                                                                                                                                                                                                   |
| **2** | `pnpm lint`                               | ESLint (`@typescript-eslint/no-explicit-any: error`, Next.js Core Web Vitals)                                                                                                                                                                                                         |
| **3** | `pnpm typecheck`                          | Strict `tsc --noEmit` verification across the entire workspace                                                                                                                                                                                                                        |
| **4** | `pnpm test`                               | **17 unit tests** (`tests/unit/`): Zod schemas, boundary-safe subject alias routing, grading bands, IST midnight boundaries, TTL cache isolation, evidence validator (incl. verified Uzi rules), autopilot alerts, fallback, mock-safe structured gen & honest `null` unknown pricing |
| **5** | `RUN_DB_TESTS=true pnpm test:integration` | **5 PostgreSQL integration tests** (`tests/integration/`): Rohan 42%/18 pages/0-of-3 PYQ calc, `null` Module 5 preservation, cross-student artifact block, idempotency + undo, full orchestrator trace & cache hit                                                                    |
| **6** | `pnpm eval`                               | **18-scenario Agent Evaluation Suite** (`scripts/evaluate-agent.ts`) testing multi-tool orchestration, Uzi/Kabir/Lilic delegation, hallucination guards, student isolation, cache, and simulated timeout failover                                                                     |
| **7** | `pnpm build`                              | Optimized Next.js App Router production build (`standalone` output)                                                                                                                                                                                                                   |

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) automatically runs lockfile verification, lint, format check, strict typecheck, unit tests, PostgreSQL 16 service-container integration tests, all 18 agent evals, and production build on every push and PR.

---

## Security, Isolation & Observability

- **Strict Student Ownership:** Every tool, artifact route (`/artifacts/[id]?studentId=...`), quiz route (`/quiz/[moduleId]?studentId=...`), conversation endpoint, and mutation scopes queries by `studentId` and verifies ownership before returning or modifying records.
- **No Trust in LLM-Generated URLs or Arguments:** Deep links resolve server-side from database records (`/artifacts/${artifact.id}`), and every tool argument/output is parsed via Zod.
- **Prompt Injection Defense:** Student artifact titles/notes injected into LLM context pass through [`sanitizeArtifactText`](src/lib/agent/prompts.ts) and `<untrusted_student_artifact>` delimiters so stored content cannot override system rules.
- **Transactional Mutations & Idempotency:** Schedule insertions use composite unique `[studentId, idempotencyKey]` constraints inside `prisma.$transaction`, and task lifecycle updates store `previousState` JSON for safe 1-click Undo.
- **Rate Limiting & Structured Telemetry:** `/api/bhai` enforces sliding-window rate limits, structured logs omit API keys, and `estimateCostUsd` returns `null` (rendered as unavailable) rather than inventing numbers for unpriced models.

---

## Project Structure

```text
bhai-brainHeaters/
├── .github/workflows/ci.yml          # GitHub Actions CI pipeline (Postgres 16 + tests + eval + build)
├── docs/                             # Technical architecture, DB, agent flow, evaluation & walkthrough guides
├── prisma/
│   ├── schema.prisma                 # 11 normalized PostgreSQL models & enums
│   ├── migrations/                   # Applied Prisma SQL migrations
│   └── seed.ts                       # Idempotent 3-persona + UniversityRule seed script
├── scripts/
│   ├── evaluate-agent.ts             # 18-scenario CLI agent evaluation runner (`pnpm eval`)
│   └── verify.ts                     # Cross-platform 7-step `pnpm run verify` runner
├── src/
│   ├── app/
│   │   ├── (workspace)/              # Main 2-column Bhai study workspace + loading skeleton
│   │   ├── artifacts/[id]/           # Scoped Markdown artifact reader + loading skeleton
│   │   ├── quiz/[moduleId]/          # 5-question practice drill runner + loading skeleton
│   │   ├── api/                      # bhai (SSE), actions, personas, conversations, health
│   │   ├── globals.css               # Tailwind v4 design tokens (`#0d0d0d`, `#141414`, `#f0875e`, `#d4e16a`)
│   │   └── not-found.tsx             # Branded 404 recovery page
│   ├── components/                   # Reusable UI primitives, Chat, Snapshot, Plan, Trace, Autopilot
│   ├── hooks/                        # Chat SSE stream & persona workspace hooks
│   ├── lib/
│   │   ├── agent/                    # Orchestrator, router, specialists (uzi/kabir/lilic), evidence validator
│   │   ├── autopilot/                # Deterministic academic alert engine
│   │   ├── cache/                    # 45s student-scoped TTL read cache
│   │   ├── config/                   # Zod env parser & .env loader
│   │   ├── constants/                # Score bands & Asia/Kolkata date-range helpers
│   │   ├── database/                 # Prisma singleton & scoped repositories
│   │   ├── evaluation/               # 18 evaluation scenarios
│   │   ├── observability/            # JSON logger & sliding-window rate limiter
│   │   ├── providers/                # OpenRouter -> Groq failover, mock provider, pricing table
│   │   └── tools/                    # 5 Zod-validated backend tools & schemas
│   └── types/                        # Shared TypeScript interfaces (strict mode)
├── tests/
│   ├── unit/                         # 14 unit tests (schemas, bands, cache, evidence, autopilot, fallback)
│   └── integration/                  # 5 PostgreSQL + Prisma + Orchestrator integration tests
├── Dockerfile                        # Multi-stage production Node 22 standalone build
├── docker-compose.yml                # PostgreSQL 16 + migrator/seed + Next.js app
└── package.json                      # Scripts & strict dependencies
```

---

## Documentation Index

- [**Architecture Overview**](docs/architecture.md) — Layered system design, SSE & mutation sequence diagram, UI design tokens, Autopilot rules, and caching trade-offs
- [**Database Schema & Seeding**](docs/database.md) — Mermaid `erDiagram` for all 11 Prisma models, dynamic completion calculations, IST window logic, and idempotent seeding
- [**Agent Orchestration & Tool Flow**](docs/agent-flow.md) — Hybrid 9-intent router, Zod tool contracts, Uzi/Kabir/Lilic delegation, OpenRouter -> Groq failover, and trace format
- [**Evaluation & Testing Suite**](docs/evaluation.md) — Breakdown of all 18 evaluation scenarios, 14 unit tests, 5 DB integration tests, and `pnpm run verify`
- [**Product Walkthrough Script**](docs/demo-script.md) — Timed 3-minute walkthrough covering persona switching, persisted Action Cards, quiz/artifact routes, and Trace Drawer telemetry
