# Evaluation Framework (`pnpm eval`)

`scripts/evaluate-agent.ts` runs **18 scenarios** in `src/lib/evaluation/runner.ts` against real seeded PostgreSQL data:

1. ATKT recovery multi-tool invocation + Uzi + grounded citations (`42%`, `30%`).
2. University eligibility routing to Uzi.
3. New QBank delegation to Kabir with `AI-Generated` disclaimer.
4. Concept doubt delegation to Lilic.
5. Existing Pluto note lookup (`Banker's Algorithm`).
6. Existing Kabir pack lookup (`Deadlocks Practice QBank`).
7. Cross-subject weak topic ranking (`Deadlocks 30%`).
8. 3-day study plan Action Card generation.
9. Invalid `studentId` safe rejection.
10. Invalid tool argument Zod rejection.
11. Unattempted Module 5 (`null` / `UNATTEMPTED`) preservation.
12. Unknown university rule refusal by Uzi (`Savitribai Phule Pune University`).
13. Simulated primary provider timeout triggering fallback.
14. Duplicate `SCHEDULE_REVISION` deduplication via `idempotencyKey`.
15. Cross-student artifact isolation (Priya denied Rohan's note).
16. Unknown subject safe empty query response.
17. Short-TTL read cache hit (`cacheHit: true`) on repeated query.
18. Grounding verification against hallucinated percentages.
