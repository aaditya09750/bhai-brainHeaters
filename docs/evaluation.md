# Evaluation & Automated Testing Suite

Bhai validates every boundary — Zod schemas, IST timezone math, TTL caching, evidence grounding, PostgreSQL transactions, multi-tool orchestration, specialist handoffs, and production Next.js bundling — through **4 complementary verification layers**.

---

## 1. Unified Verification Runner (`pnpm run verify`)

[`scripts/verify.ts`](../scripts/verify.ts) executes all 7 quality gates sequentially across Windows (PowerShell / `cmd`) and POSIX shells (Linux / macOS / Docker):

```powershell
pnpm run verify
```

| Stage       | Command                 | Scope                                                                                                        |
| :---------- | :---------------------- | :----------------------------------------------------------------------------------------------------------- |
| **`[1/7]`** | `pnpm format`           | Enforces Prettier code & markdown formatting repository-wide                                                 |
| **`[2/7]`** | `pnpm lint`             | Enforces strict ESLint rules (`@typescript-eslint/no-explicit-any: error`, unused vars, React hooks)         |
| **`[3/7]`** | `pnpm typecheck`        | Strict `tsc --noEmit` verification (`strict: true`, zero implicit `any`)                                     |
| **`[4/7]`** | `pnpm test`             | Runs **17 unit tests** in `tests/unit/`                                                                      |
| **`[5/7]`** | `pnpm test:integration` | Runs **5 PostgreSQL + Prisma + Orchestrator integration tests** (`RUN_DB_TESTS=true` injected automatically) |
| **`[6/7]`** | `pnpm eval`             | Runs **18 end-to-end Agent Evaluation Scenarios** (`scripts/evaluate-agent.ts`)                              |
| **`[7/7]`** | `pnpm build`            | Verifies full production Next.js App Router compilation (`next build`)                                       |

---

## 2. Unit & DB Integration Test Coverage

### Unit Tests (`tests/unit/` — 17 Tests)

- **`schemas-and-bands.test.ts` (10 tests):** Validates input rejection on empty/invalid tool arguments, discriminated union validation for `mutate_study_plan_or_recommend_action`, punctuation-safe abbreviation routing (`"OS?"`, `"DBMS?"`), `classifyScoreBand` thresholds (`CRITICAL`, `NEEDS_IMPROVEMENT`, `MODERATE`, `GOOD`, `UNATTEMPTED`), starter prompt formatting, and `Asia/Kolkata` day boundary calculations around UTC midnight.
- **`cache-evidence-fallback.test.ts` (7 tests):** Verifies per-student TTL cache isolation & mutation invalidation, evidence validator detection of hallucinated percentages, verified Uzi rule percentage allowance, Autopilot critical alert evaluation, unknown model pricing returning `null`, deterministic timeout simulation in `generateWithProviderFallback`, and offline `generateStructuredWithFallback` guard in mock mode.

### Database Integration Tests (`tests/integration/db-and-orchestrator.test.ts` — 5 Tests)

1. Calculates Rohan's Operating Systems material progress (`42%`, `18 pages left`, `0/3 PYQs`) directly from normalized PostgreSQL tables.
2. Preserves `quizScore: null` and `UNATTEMPTED` band for Module 5 (`File Systems & I/O`).
3. Rejects cross-student artifact access when Priya requests Rohan's saved artifact.
4. Enforces duplicate `SCHEDULE_REVISION` blocking via `idempotencyKey`, task completion persistence, and `UNDO_TASK` restoration.
5. Executes `orchestrateBhaiTurn` end to end (forced into deterministic `AI_MODE=mock` with `resetEnvCache()` inside `beforeAll`/`afterAll` for stable DB/trace/cache assertions) and confirms `cacheHit: true` on the immediate second turn.

---

## 3. Agent Evaluation Suite (`pnpm eval` — 18 Scenarios)

[`src/lib/evaluation/runner.ts`](../src/lib/evaluation/runner.ts) enforces `AI_MODE=mock` + `ENABLE_FALLBACK_SIMULATOR=true` + `resetEnvCache()` and evaluates 18 concrete agentic behaviors against live seeded PostgreSQL data:

|   #    | Category                 | Scenario Verified                                                                                                |
| :----: | :----------------------- | :--------------------------------------------------------------------------------------------------------------- |
| **01** | Multi-Tool Orchestration | ATKT recovery invokes all 4 read tools + Uzi and cites live OS completion & weakest module `%`                   |
| **02** | Specialist Routing       | University ATKT eligibility question routes visibly to **Uzi**                                                   |
| **03** | Specialist Routing       | New QBank prompt delegates to **Kabir** and tags saved pack as AI-generated (not official PYQ)                   |
| **04** | Specialist Routing       | Concept doubt delegates to **Lilic** and references saved Lilic history                                          |
| **05** | Resource Reuse           | Saved Pluto note lookup retrieves _Banker's Algorithm_                                                           |
| **06** | Resource Reuse           | Saved Kabir pack lookup retrieves _Deadlocks Practice QBank_                                                     |
| **07** | Cross-Subject Analysis   | `"Where am I weak right now..."` invokes `get_weak_topics` and surfaces the active lowest-scoring module from DB |
| **08** | Study Planning           | `"Plan my next 3 days"` calls `get_study_plan` and outputs `SCHEDULE_REVISION` Action Card                       |
| **09** | Security / Isolation     | Non-existent `studentId` is safely rejected                                                                      |
| **10** | Validation               | Invalid tool argument (`studentId: ""`) fails Zod `InputSchema` parsing                                          |
| **11** | Null Integrity           | Unattempted Module 5 returns `quizScore: null` and `UNATTEMPTED`                                                 |
| **12** | Anti-Hallucination       | Missing university rules (`SPPU` grace marks for Arjun) triggers honest refusal from Uzi                         |
| **13** | Reliability / Failover   | `simulateFallback: true` triggers failover and sets `fallbackTriggered: true`                                    |
| **14** | Idempotency              | Duplicate `SCHEDULE_REVISION` call returns `deduplicated: true` without creating extra rows                      |
| **15** | Access Control           | Cross-student `OPEN_PLUTO_NOTE` access (`Priya -> Rohan`) throws denial error                                    |
| **16** | Boundary Handling        | Unknown subject (`"Quantum Basketweaving"`) returns `subjects: []` cleanly                                       |
| **17** | Performance / Cache      | Repeated telemetry query hits the 45s TTL cache (`cacheHit: true`)                                               |
| **18** | Grounding Guard          | Response never fabricates unseeded percentages (e.g., `99%`)                                                     |

---

## 4. Continuous Integration (`.github/workflows/ci.yml`)

Every push and pull request targeting `main` or `master` runs an isolated CI job backed by a `postgres:16-alpine` service container:

1. `pnpm install --frozen-lockfile`
2. `pnpm db:generate`, `pnpm db:deploy`, `pnpm db:seed`
3. `pnpm lint`, `pnpm format:check`, `pnpm typecheck`
4. `pnpm test`, `pnpm test:integration` (`RUN_DB_TESTS=true`), `pnpm eval`
5. `pnpm build`
