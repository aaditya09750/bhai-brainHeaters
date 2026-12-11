# Database Schema & Seeding

Bhai uses **PostgreSQL** via **Prisma ORM** (`prisma/schema.prisma`) with **11 normalized relational tables**, strict foreign-key cascades, composite uniqueness constraints, and repeatable idempotent seeding (`prisma/seed.ts`). Student metrics are never stuffed into a single monolithic JSON blob.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    Student ||--o{ Subject : "enrolls in"
    Student ||--o{ StudyMaterialProgress : "tracks"
    Student ||--o{ ModulePerformance : "scores"
    Student ||--o{ AgentArtifact : "owns"
    Student ||--o{ StudyPlanTask : "schedules"
    Student ||--o{ StudySession : "logs"
    Student ||--o{ Conversation : "has"
    Student ||--o{ AgentTrace : "records"

    Subject ||--o{ StudyMaterialProgress : "contains"
    Subject ||--o{ ModulePerformance : "evaluates"
    Subject ||--o{ AgentArtifact : "scopes"
    Subject ||--o{ StudyPlanTask : "targets"
    Subject ||--o{ StudySession : "tracks"

    Conversation ||--o{ ChatMessage : "contains"
    Conversation ||--o{ AgentTrace : "links"
    ChatMessage ||--o| AgentTrace : "produces"

    Student {
        string id PK
        string slug UK
        string email UK
        int semester
        string university
        string regulationYear
        int dailyTargetMinutes
        string timezone
    }

    Subject {
        string id PK
        string studentId FK
        string name
        string code
        datetime examDate
        boolean atktStatus
    }

    StudyMaterialProgress {
        string id PK
        string studentId FK
        string subjectId FK
        enum materialType
        int totalPages
        int completedPages
        int totalItems
        int completedItems
    }

    ModulePerformance {
        string id PK
        string studentId FK
        string subjectId FK
        int moduleNumber
        string moduleName
        int quizScore
        int labScore
        int quizAttempts
    }

    AgentArtifact {
        string id PK
        string studentId FK
        string subjectId FK
        enum agentType
        enum artifactType
        boolean isAiGenerated
        string deepLink
    }

    StudyPlanTask {
        string id PK
        string studentId FK
        string subjectId FK
        datetime scheduledAt
        enum priority
        enum status
        string idempotencyKey
        json previousState
    }

    AgentTrace {
        string id PK
        string requestId UK
        string studentId FK
        json toolsCalled
        json specialistHandoffs
        int totalLatencyMs
        json tokenUsage
        float estimatedCostUsd
        boolean fallbackTriggered
        boolean cacheHit
    }

    UniversityRule {
        string id PK
        string university
        string regulationYear
        enum ruleType
        boolean isOfficial
        boolean isDemoData
    }
```

---

## 2. Relational Models & Constraints

| Model                       | Purpose                                                                                               | Key Unique / Index Constraints                                               |
| :-------------------------- | :---------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| **`Student`**               | Persona identity, university, regulation year, `dailyTargetMinutes`, `timezone` (`Asia/Kolkata`)      | `@unique slug`, `@unique email`                                              |
| **`Subject`**               | Enrolled subjects, `examDate`, `atktStatus`                                                           | `@@unique([studentId, code])`, `@@index([studentId])`                        |
| **`StudyMaterialProgress`** | Counters for `BH_NOTES`, `PYQ`, `VIVA_IMP`, `QBANK`, `OTHER`                                          | `@@unique([studentId, subjectId, materialType, title])`                      |
| **`ModulePerformance`**     | Per-module quiz/lab scores (`Int?`) & attempt counters                                                | `@@unique([studentId, subjectId, moduleNumber])`                             |
| **`AgentArtifact`**         | Saved `PLUTO`, `KABIR`, `LILIC` notes, QBanks, PYQ packs, doubts (`isAiGenerated`, `deepLink`)        | `@@unique([studentId, agentType, artifactType, title])`                      |
| **`StudyPlanTask`**         | Study tasks with `status`, `priority`, `source`, `idempotencyKey`, `previousState` (for 1-click Undo) | `@@unique([studentId, idempotencyKey])`, `@@index([studentId, scheduledAt])` |
| **`StudySession`**          | Reading, quiz, revision, and lab sessions powering weekly study minutes & consecutive streak          | `@@index([studentId, startedAt])`                                            |
| **`Conversation`**          | Scoped conversation threads with student & optional default subject                                   | `@@index([studentId, updatedAt])`                                            |
| **`ChatMessage`**           | `USER`, `ASSISTANT`, or `SYSTEM` messages + UI trace/action-card metadata                             | `@@index([conversationId, createdAt])`                                       |
| **`AgentTrace`**            | Full execution audit per assistant message (latencies, tokens, cost, provider, fallback, cacheHit)    | `@unique requestId`, `@unique messageId`, `@@index([studentId, createdAt])`  |
| **`UniversityRule`**        | Structured university ordinance fixtures tagged with `isOfficial` & `isDemoData`                      | `@@unique([university, regulationYear, ruleType])`                           |

---

## 3. Domain Calculations & Consistency Guarantees

- **Derived Completion Metrics (`src/lib/database/repositories/progress.repo.ts`):** Percentages (`42%` for Rohan's OS) and remaining pages (`18 pages`) are calculated dynamically from `totalPages`, `completedPages`, `totalItems`, and `completedItems` rather than stored in stale separate columns.
- **Null Score Integrity (`src/lib/database/repositories/performance.repo.ts`):** Modules with no attempts keep `quizScore: null` / `labScore: null` and map to `UNATTEMPTED` (`dataAvailable: false`). Missing scores are never coerced to `0`.
- **IST Day Boundaries (`src/lib/constants/timezone.ts`):** Plan ranges (`today`, `3days`, `week`) and available daily study slots use `Asia/Kolkata` (`UTC+05:30`) so tasks around UTC midnight stay assigned to the correct Indian calendar day.
- **Overdue Identification (`src/lib/database/repositories/plan.repo.ts`):** Incomplete tasks (`TODO` / `IN_PROGRESS`) whose `scheduledAt` timestamp precedes the start of today (or `now` for earlier today) surface cleanly in the `overdue` bucket without requiring a cron job.
- **Transactional Quiz & Plan Writes:** Submitting a quiz executes `recordQuizAttemptForStudent` inside `prisma.$transaction`, incrementing `quizAttempts`, saving `quizScore`, and inserting a 15-minute `QUIZ` `StudySession`. Scheduling tasks enforces idempotency via `[studentId, idempotencyKey]`.

---

## 4. Repeatable Idempotent Seeding (`prisma/seed.ts`)

Running `pnpm db:seed` multiple times uses composite `upsert` keys across `Student`, `Subject`, `StudyMaterialProgress`, `ModulePerformance`, `AgentArtifact`, and `UniversityRule` (plus guarded initial seed checks on tasks, sessions, and starter conversations) so re-seeding restores baseline demo scores cleanly without duplicating rows:

```powershell
pnpm db:generate   # Generate Prisma Client types
pnpm db:migrate    # Apply SQL migrations in development
pnpm db:deploy     # Apply committed migrations in CI / Docker / production
pnpm db:seed       # Seed or restore Rohan, Priya, Arjun + UniversityRule fixtures
```
