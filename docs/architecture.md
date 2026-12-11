# Architecture Overview

## Layered Design

1. **Presentation (`src/app/`, `src/components/`)**: Next.js App Router pages (`/` workspace, `/artifacts/[id]`, `/quiz/[moduleId]`) rendered in the dark charcoal (`#0d0d0d`) + coral accent (`#f0875e`) design language.
2. **API Boundary (`src/app/api/`)**: Zod-validated Route Handlers with sliding-window rate limiting and SSE streaming (`/api/bhai`), idempotent mutations (`/api/actions`), persona loading (`/api/personas`), conversation CRUD (`/api/conversations`), and readiness probe (`/api/health`).
3. **Agentic Layer (`src/lib/agent/`)**: Hybrid intent router, concurrent read-tool executor, specialist handoffs (`Uzi`, `Kabir`, `Lilic`), prompt-injection delimiter (`<untrusted_student_artifact>`), evidence validator, and grounded formatter.
4. **Tools & Cache (`src/lib/tools/`, `src/lib/cache/`)**: 5 allowlisted tools validating both inputs and outputs via Zod, backed by a 45-second per-student TTL cache invalidated automatically on mutations.
5. **Data Layer (`src/lib/database/`, `prisma/`)**: Normalized PostgreSQL schema via Prisma ORM with student-scoped repository functions and transactions.
