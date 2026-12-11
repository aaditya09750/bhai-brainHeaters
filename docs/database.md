# Database Schema & Seeding

## Relational Models (`prisma/schema.prisma`)

- `Student`: Core persona identity, university, regulation year, daily study target, timezone (`Asia/Kolkata`).
- `Subject`: Enrolled subjects, exam dates, ATKT flag (`atktStatus`).
- `StudyMaterialProgress`: Per-material page/item counters (`BH_NOTES`, `PYQ`, `VIVA_IMP`, `QBANK`). Completion `%` and remaining pages are computed dynamically rather than stored independently.
- `ModulePerformance`: Quiz & lab scores per module; unattempted assessments remain `null`.
- `AgentArtifact`: Saved work from `PLUTO`, `KABIR`, and `LILIC` with `isAiGenerated` flag and server-resolved `deepLink`.
- `StudyPlanTask`: Scheduled tasks with `idempotencyKey` (`[studentId, idempotencyKey]`) for duplicate prevention and `previousState` JSON for 1-click Undo.
- `StudySession`: Timestamped reading/quiz/revision logs powering weekly hours and consecutive-day streaks.
- `Conversation` & `ChatMessage`: Scoped chat history with tool/evidence/action-card metadata.
- `AgentTrace`: Persisted telemetry (`toolsCalled`, `specialistHandoffs`, `totalLatencyMs`, `tokenUsage`, `estimatedCostUsd`, `primaryProvider`, `fallbackProvider`, `fallbackTriggered`, `cacheHit`).
- `UniversityRule`: Regulation records tagged with `isOfficial` and `isDemoData` flags so Uzi never fabricates unverified cutoffs.

## Idempotent Seed (`prisma/seed.ts`)

Run `pnpm db:seed` repeatedly without duplicating students, subjects, artifacts, or tasks.
