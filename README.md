# Bhai — The Agentic Study Orchestrator

> BrainHeaters AI Full-Stack Engineering Assessment · Built with **Next.js App Router**, **TypeScript (Strict)**, **Tailwind CSS v4**, **Prisma + PostgreSQL**, **Zod**, and **Vercel AI SDK v7**.

Bhai is a central agentic study orchestrator that connects fragmented student modules (**Study Materials**, **Quizzes & Labs**, **Study Planner**) and specialist AI agents (**Uzi**, **Kabir**, **Lilic**) into one grounded workspace where tool calls, specialist handoffs, provider failovers, and database mutations are real and persisted.

---

## Architecture

```mermaid
flowchart TD
    S["Student / Persona Switcher (Rohan · Priya · Arjun)"] --> UI["Two-Column Workspace (Next.js App Router)"]
    UI -->|POST /api/bhai SSE| ORCH["Agent Orchestrator"]
    UI -->|POST /api/actions| ACT["Action & Mutation Handler"]
    UI -->|GET /api/personas| SNAP["Right Panel: Snapshot + My Plan"]

    ORCH --> ROUTER["Hybrid Intent + Tool Router"]
    ROUTER -->|Concurrent Read Tools + 45s TTL Cache| TOOLS["5 Zod-Validated Backend Tools"]
    ROUTER -->|Conditional Handoff| SPEC["Specialist Handlers"]

    subgraph TOOLS_GRP ["Backend Tools (Zod Input + Zod Output)"]
        T1["get_student_progress"]
        T2["get_weak_topics"]
        T3["get_agent_artifacts"]
        T4["get_study_plan (Asia/Kolkata)"]
        T5["mutate_study_plan_or_recommend_action"]
    end
    TOOLS --- TOOLS_GRP

    subgraph SPEC_GRP ["Specialists"]
        U["Uzi · University / ATKT Rules"]
        K["Kabir · QBank / PYQ / VIVA Packs"]
        L["Lilic · Concept & Doubt Solver"]
    end
    SPEC --- SPEC_GRP

    TOOLS_GRP --> REPO["Student-Scoped Prisma Repositories"]
    SPEC_GRP --> REPO
    ACT --> T5
    REPO --> PG[("PostgreSQL (11 Normalized Tables)")]

    ORCH --> PROV["OpenRouter -> Groq Fallback -> Deterministic Mock Mode"]
    PROV --> EV["Evidence Validator + Grounded Citations"]
    EV -->|Streams tool_status, specialist_handoff, text_delta, action_cards, trace| UI
    ORCH -->|Persists Trace| PG
```

---

## Key Capabilities

1. **Five Zod-Validated Backend Tools** (`src/lib/tools/`):
   - `get_student_progress(studentId, subject?)` — real BH Notes %, remaining pages, PYQ/VIVA counts, weekly hours, streak.
   - `get_weak_topics(studentId, subject?)` — ranks quiz/lab scores (`<40%` Critical, `40–59%` Needs Improvement, `60–74%` Moderate, `75%+` Good); preserves `null` for unattempted modules.
   - `get_agent_artifacts(studentId, subject?)` — fetches saved Pluto notes, Kabir packs, and Lilic doubts with validated internal deep links.
   - `get_study_plan(studentId, range)` — `today | 3days | week` computed in `Asia/Kolkata`, detecting overdue tasks and free daily slots.
   - `mutate_study_plan_or_recommend_action(studentId, action)` — transactional idempotent scheduling (`SCHEDULE_REVISION`), ownership-verified navigation (`OPEN_PLUTO_NOTE`, `OPEN_KABIR_PACK`, `START_QUIZ`), and Uzi rules (`ASK_UZI_RULE`).
2. **Three Specialist Handlers** (`src/lib/agent/specialists/`):
   - **Uzi**: Reads stored `UniversityRule` records (demo-labelled fixtures vs official). Refuses to fabricate passing cutoffs or grace marks when records are absent.
   - **Kabir**: Reuses existing practice packs when available; saves new AI-generated QBanks clearly labeled as non-official practice material.
   - **Lilic**: Explains difficult concepts step-by-step and references prior saved student doubts.
3. **LLM Reliability, Two-Provider Failover & Deterministic Mock Mode** (`src/lib/providers/fallback.ts`):
   - Runs **OpenRouter** primary → **Groq** fallback with `AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS)` when live keys are set (`AI_MODE=live`).
   - Ships with **Deterministic Mock Mode** (`AI_MODE=mock`) executing the exact same PostgreSQL queries, Zod tools, specialists, cache, and trace persistence with zero API keys needed.
   - Includes a **Developer Fallback Simulator** toggle in the header so reviewers can test an authentic primary timeout → failover path in the Trace Drawer.
4. **Two-Column Study Workspace + Developer Trace Drawer**:
   - **1-Click Persona Switcher**: **Rohan** (Sem 5 OS ATKT in 4 days, 42% read, 18 pages left, 30% Deadlocks, 0/3 PYQs), **Priya** (Sem 6 Exam Week), **Arjun** (Sem 4 Regular).
   - **6 Auto-Filled Starter Prompts**, real SSE **Tool-Step Pills**, `"Based on your data"` evidence chips, interactive **Action Cards**, **Bhai Autopilot** alerts (approval required), **My Study Plan** with **Undo** + persistence across page refresh, and **Developer Trace Drawer**.

---

## Quick Start (< 3 Minutes with Docker)

```bash
git clone <repository-url>
cd bhaiAssesment-BH
cp .env.example .env
docker compose up --build
```

Docker Compose automatically:

1. Starts PostgreSQL 16 and waits for healthcheck.
2. Runs `prisma migrate deploy` and idempotent `prisma/seed.ts`.
3. Launches the Next.js production server at **http://localhost:3000**.

---

## Local Development Setup (pnpm)

```bash
# 1. Start PostgreSQL
docker compose -f docker-compose.dev.yml up -d db

# 2. Configure environment
cp .env.example .env

# 3. Install dependencies, generate Prisma client, migrate & seed
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 4. Start Next.js dev server
pnpm dev
```

### Live LLM Mode (Optional)

In `.env`, set `AI_MODE=live` and add `OPENROUTER_API_KEY` and/or `GROQ_API_KEY`. Keys stay strictly server-side.

### Developer Fallback Testing

1. Ensure `ENABLE_FALLBACK_SIMULATOR=true` in `.env` (or click **Simulate Fallback** in the workspace header).
2. Send any prompt and open **Inspect Trace** on the response to view `fallbackTriggered: true`, `fallbackReason`, and the provider switch.

---

## Testing & Evaluation Commands

```bash
pnpm lint               # ESLint checks (no any, strict rules)
pnpm format:check       # Prettier check
pnpm typecheck          # Strict TypeScript (`tsc --noEmit`)
pnpm test               # Unit tests (Zod schemas, bands, IST timezone, cache, validator, fallback)
RUN_DB_TESTS=true pnpm test:integration  # PostgreSQL + Prisma integration tests
pnpm eval               # 18-scenario Agent Evaluation Suite
pnpm check              # Combined lint + format:check + typecheck + test
```

---

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Database Schema & Seeding](docs/database.md)
- [Agent Orchestration & Tool Flow](docs/agent-flow.md)
- [Evaluation Suite Reference](docs/evaluation.md)
- [3-Minute Demo Script](docs/demo-script.md)
