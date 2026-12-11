# 3-Minute Demo & Loom Recording Script

This walkthrough hits every mandatory assessment requirement in under 3 minutes at **http://localhost:3000**.

---

## Pre-Recording Checklist

1. Run `pnpm db:seed` if you tested earlier so **Rohan** starts at the exact baseline (**OS 42% complete**, **18 pages left**, **Deadlocks 30%**, **0/3 PYQs**, **1 overdue task**).
2. Confirm `ENABLE_FALLBACK_SIMULATOR=true` and `ENABLE_TRACE_DRAWER=true` in `.env` (use `AI_MODE=live` with OpenRouter/Groq keys or `AI_MODE=mock` for instant zero-latency replay).
3. Start the server cleanly with `pnpm run dev:turbo`.

---

## Minute-by-Minute Walkthrough

### `0:00 – 0:35` · Persona Switcher & Live Database Snapshot

- Open **http://localhost:3000** showing **Rohan Deshmukh** (Sem 5 · Operating Systems ATKT in **4 days**).
- Point to the right-side **Student Snapshot** (`55%` overall / OS `42%`, `5d` streak, **Deadlocks 30% Critical**, **1 overdue task**, **Bhai Autopilot** critical alerts requiring explicit approval).
- Click **Priya** and **Arjun** in the top switcher bar to demonstrate instant PostgreSQL-backed switching (`Subjects`, `Gaps & Stats`, `Saved Work`, and the **6 auto-filled starter prompts** adapt dynamically), then switch back to **Rohan**.

### `0:35 – 1:30` · Multi-Tool ATKT Query, Uzi Handoff & Persisted Action Card

- Click starter prompt #4: **"How can I clear my ATKT in Operating Systems?"**.
- Narrate the live streaming sequence:
  - Concurrent **Tool-Step Pills** (`get_student_progress`, `get_weak_topics`, `get_agent_artifacts`, `get_study_plan`).
  - Visible **Uzi — University Rules Specialist** handoff banner.
  - Grounded streamed answer referencing Rohan's exact numbers (**42%**, **18 pages left**, **Deadlocks 30%**, saved **Pluto Note: Banker's Algorithm**, **Kabir QBank**) + **"Based on your data"** citation chips.
- Click **"+ Add 3-Day Plan to My Schedule"** on the first Action Card:
  - Right-side **My Study Plan** updates immediately in **Today / Upcoming**.
  - Press **F5 / Refresh** to verify tasks persist in PostgreSQL.
  - Click **Complete** on a task and then **Undo** to demonstrate transactional undo history.

### `1:30 – 2:15` · Interactive Quiz Runner, Artifact Reader & Ownership Isolation

- Click **"Start 5-Question Quiz"** (or jump to **Deadlocks** under **Gaps & Stats**) to open `/quiz/[moduleId]`.
- Answer all 5 questions using the `A`–`D` option rows and submit → highlight the updated percentage, per-question **Key takeaway**, and **Return to Updated Snapshot**.
- Open **Pluto Note: Banker's Algorithm** under **Saved Work** (`/artifacts/[id]`) → test **Copy Markdown**.
- Remove `?studentId=...` from the browser URL bar to show the branded **Missing Student Ownership Context** security guard, then return to `/`.

### `2:15 – 3:00` · Kabir/Lilic Specialists, Simulated Fallback & Trace Drawer

- Open **Dev -> Simulate Fallback** (`ON`) in the header bar.
- Ask a university rule or new QBank question (e.g., **"Generate a new QBank for Memory Management"** or switch to **Arjun** and ask **"What are the exact SPPU grace mark rules?"** to show Uzi refusing to guess without verified circulars).
- Click **Inspect Trace** on the message:
  - Highlight `toolsCalled` with per-tool latency & validated summaries.
  - Point out `fallbackTriggered: true`, `fallbackReason`, primary provider -> fallback provider switch, `tokenUsage`, and honest `estimatedCostUsd`.
  - Repeat the same read query within 45 seconds and open Trace again to highlight **`cacheHit: true`**.
