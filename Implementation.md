# Implementation Plan (Phase-wise)

## 1. Purpose

This document breaks the **HomeFit Guided** MVP into implementation phases that can be executed incrementally (e.g., with Cursor). It is based on:

- `PRD.md` — product requirements and acceptance criteria
- `Architecture.md` — recommended technical architecture
- `stitch_wireframe_workout_app/` — wireframe flow and `workout_design_system.md`

Use this as the execution guide. If a decision conflicts, prefer: **PRD requirements > Architecture.md > wireframe visuals/copy** (wireframes are direction, not final behavior).

## 2. How to Use This Document with Cursor

For each phase, give Cursor:
1. The phase goal and scope from this file.
2. The relevant FR/NFR IDs from `PRD.md`.
3. The relevant section from `Architecture.md`.
4. The matching wireframe screen(s) from `stitch_wireframe_workout_app/`.

### Suggested Cursor prompt template

```text
Implement Phase X from Implementation.md.

Context:
- Read PRD.md (focus: <FR/NFR IDs>)
- Read Architecture.md (focus: <section names>)
- Use stitch_wireframe_workout_app/<screen>/ as UI reference

Scope for this phase only:
- <paste phase tasks>

Constraints:
- Mobile-first, no-equipment, small-space workouts only
- No mandatory sign-up
- Keep code typed and modular
- Add/update tests for new logic
- Do not implement out-of-scope features

Deliver:
- Code changes
- Brief summary of files changed
- How to verify (commands/manual steps)
```

### Working rules (all phases)
- Keep the MVP **local-first** (no backend/auth required for core flow).
- Use **TypeScript** and a modular structure (`features/`, `domain/`, `services/`, `content/`).
- Keep timers **timestamp-based** (do not rely on interval-only counters).
- Persist active session snapshots for refresh recovery.
- Avoid unrealistic weight-loss claims in copy/content.
- Add tests alongside logic (selection, timer/state machine, persistence, reports).

## 3. MVP Scope / Phase Map

| Phase | Goal | Primary PRD coverage |
|---|---|---|
| 0 | Project foundation and conventions | NFR-1/3/4 foundation |
| 1 | Domain model, content pack, design system tokens | FR-6, FR-17-20, NFR-3 |
| 2 | Onboarding + plan selection + home/dashboard | FR-1-5, FR-14-15 (snapshot) |
| 3 | Workout preview + guided session player | FR-6-12, NFR-5 |
| 4 | Rest flow, completion, persistence/recovery | FR-8-13, NFR-5/6/7 |
| 5 | Reports/history + consistency metrics | FR-13-16 |
| 6 | QA hardening, accessibility, performance, release readiness | NFR-1-7, Release criteria |

## 4. Phase 0 — Project Foundation

### Goal
Create a clean, runnable frontend project with the structure and tooling needed for phased implementation.

### Inputs / references
- `Architecture.md` sections 3, 5, 12, 13
- `stitch_wireframe_workout_app/workout_design_system.md`

### Tasks
- [ ] Initialize a Vite + React + TypeScript app (or equivalent SPA stack).
- [ ] Configure Tailwind CSS (or CSS variables) and base global styles.
- [ ] Add routing (`/onboarding`, `/home`, `/workout/:planId`, `/workout/:planId/session`, `/workout/:planId/complete`, `/reports`).
- [ ] Create folder structure:
  - `src/app/`, `src/pages/`, `src/components/`, `src/features/`, `src/domain/`, `src/content/`, `src/services/`, `src/utils/`
- [ ] Add lint/format/test setup (ESLint, Prettier, Vitest + React Testing Library; Playwright optional now or Phase 6).
- [ ] Add basic app shell/layout (mobile-first container, safe-area spacing).
- [ ] Add a placeholder home page to confirm build works.

### Files to create/update (suggested)
- `package.json`, `vite.config.ts`, `tsconfig*.json`
- `tailwind.config.*`, `postcss.config.*`, `src/index.css`
- `src/app/App.tsx`, `src/app/routes.tsx`, `src/main.tsx`
- `src/pages/*` (placeholders)

### Cursor prompt (phase-specific)
```text
Implement Phase 0 from Implementation.md. Set up a Vite + React + TypeScript mobile-first SPA with routing and folder structure from Architecture.md. Use workout_design_system.md tokens as the styling baseline. Do not build feature logic yet; create placeholders and ensure the app runs.
```

### Acceptance criteria
- [ ] `npm install` and `npm run dev` work.
- [ ] `npm run build` succeeds.
- [ ] Routes render placeholder screens without errors.
- [ ] Base layout is mobile-first and uses design tokens (colors/type/spacing).

## 5. Phase 1 — Domain Model, AI Plan Contract, and Design System

### Goal
Establish typed domain models, a Groq-compatible workout JSON contract/validator, and reusable UI primitives.

### Inputs / references
- `Architecture.md` sections 5.4, 6, 7.3-7.4, 13.1
- `PRD.md` FR-6, FR-17-20
- `stitch_wireframe_workout_app/workout_design_system.md`

### Tasks
- [ ] Define domain types (`Goal`, `DurationMinutes`, `WorkoutPlan`, `Exercise`, `PlanExercise`, `SessionRecord`, etc.).
- [ ] Decide and codify goal taxonomy (resolve wireframe mismatch):
  - Recommended: `Fat loss`, `Strength`, `Stamina`, `Endurance` (PRD-aligned)
  - If `Weight Loss/Gain` are used in UI copy, avoid guaranteed outcome claims.
- [ ] Define the LLM workout JSON schema/contract (fields, enums, durations, required cues/modifications).
- [ ] Add plan validation utility (schema + content rules): no equipment, small-space safe, required cues/common mistake/modification, valid timing/reps.
- [ ] Create a small bundled fallback plan set (`src/content/fallbackPlans/`) for offline/API-failure use.
- [ ] Implement design tokens and base components:
  - `Button`, `Chip`, `Card`, `ProgressBar`, `TimerRing`, `PageHeader`, `BottomActionBar`
- [ ] Add icon/visual asset strategy (local SVG/illustrations placeholders acceptable).

### Files to create/update (suggested)
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/domain/workoutSchema.ts` (or zod schema)
- `src/content/fallbackPlans/*.json`
- `src/content/index.ts`
- `src/components/ui/*`
- `src/styles/tokens.css` (or Tailwind theme mapping)
- `scripts/validate-content.ts` (optional but recommended)

### Cursor prompt (phase-specific)
```text
Implement Phase 1 from Implementation.md. Create domain types, a Groq workout JSON schema/validator, and a small fallback workout set that satisfies PRD FR-17 to FR-20. Add base UI components mapped to workout_design_system.md. Do not build full screens yet except minimal placeholders.
```

### Acceptance criteria
- [ ] TypeScript types compile and are used by schema/validator/fallback content.
- [ ] Plan validator rejects invalid/missing fields and constraint violations.
- [ ] Fallback plans pass validation.
- [ ] Every exercise has cues, a common-mistake note, and a modification.
- [ ] Base UI components render consistently on mobile widths.

## 6. Phase 2 — Onboarding, AI Plan Generation (Cached), and Home Dashboard

### Goal
Let a user pick a goal and duration, generate or reuse a cached plan, and start from the home screen quickly.

### Inputs / references
- `Architecture.md` sections 5.2, 7.1-7.2, 9
- `PRD.md` FR-1-5, FR-14-15, NFR-1, NFR-7
- Wireframes: `1._onboarding_goal_setup`, `2._home_dashboard_today_s_plan`

### Tasks
- [ ] Build onboarding screen with:
  - goal selector (FR-1)
  - duration selector `15/20/30` (FR-2) **(add missing wireframe control)**
  - no-equipment/small-space defaults shown/confirmed (FR-3)
  - primary CTA "Build My Plan" / "Start" path
- [ ] Implement Groq workout generation service:
  - read API key/model from env (`GROQ_API_KEY`, optional `GROQ_MODEL`)
  - send a structured prompt requesting JSON-only output
  - parse and validate response against the workout schema before use
- [ ] Implement local plan cache (token-saving):
  - cache key from goal + duration + constraints + schema/prompt version
  - persist "Today's Plan" by date
  - reuse cached plan when available (no LLM call)
  - only regenerate on explicit user action ("Generate new variation")
- [ ] Add fallback behavior:
  - if Groq fails, use last cached plan for same inputs or bundled fallback plan
  - show a friendly error/retry state (no crash)
- [ ] Build home dashboard screen:
  - greeting + selected goal
  - today's plan card with metadata and "Start Workout" CTA
  - "Generate new variation" (optional secondary action)
  - category/quick links (aligned to final goal taxonomy)
  - weekly consistency/progress snapshot (can be placeholder data until Phase 5 persistence is complete)
- [ ] Persist user preferences locally (`goal`, `duration`, constraints).
- [ ] Ensure flow to workout preview/start works in one tap from home.

### Files to create/update (suggested)
- `src/features/onboarding/*`
- `src/features/plan/planService.ts` (cache + generate/reuse orchestration)
- `src/features/plan/planService.test.ts`
- `src/services/llm/groqClient.ts`
- `src/services/llm/workoutPrompt.ts`
- `src/services/storage/preferencesStorage.ts`
- `src/services/storage/planCacheStorage.ts`
- `src/pages/OnboardingPage.tsx`
- `src/pages/HomePage.tsx`

### Cursor prompt (phase-specific)
```text
Implement Phase 2 from Implementation.md. Build onboarding and home dashboard based on wireframes 1 and 2, but add the missing duration selector required by PRD FR-2. Use Groq to generate workout plans from user inputs, then cache and reuse plans locally so no LLM call happens when a valid cached plan exists. Add "Generate new variation" as the only regeneration path.
```

### Acceptance criteria
- [ ] New user can select goal + duration and reach a startable plan quickly.
- [ ] A generated plan is validated before being shown/saved.
- [ ] The same inputs/day reuse a cached plan (no repeated LLM generation).
- [ ] "Generate new variation" creates a new plan and caches it.
- [ ] Preferences and today's plan persist after refresh.
- [ ] No sign-up/auth is required.

## 7. Phase 3 — Workout Preview and Guided Session Player

### Goal
Implement the core guided workout experience: preview, exercise guidance, timer, and progress controls.

### Inputs / references
- `Architecture.md` sections 5.2, 8.1-8.4
- `PRD.md` FR-6-12, NFR-3, NFR-5
- Wireframes: `3._workout_detail_preview`, `4._active_guided_workout_player`

### Tasks
- [ ] Build workout detail/preview screen:
  - ordered exercise list
  - duration/rest/round metadata
  - visual preview and "Begin Session" CTA
- [ ] Implement session state machine/reducer (`idle/ready/work_active/rest_active/paused/completed`).
- [ ] Build active workout player UI:
  - current exercise name and visual cue
  - plain-language form cues + common mistake/modification
  - timer ring/countdown
  - controls: pause/resume, mark exercise done, next/previous (as designed)
  - progress indicator (exercise X of Y, elapsed/remaining)
- [ ] Use timestamp-based timer math (`Date.now()`, phase end/remaining).
- [ ] Handle work -> rest -> next exercise transitions.
- [ ] Keep state in URL/session context so refresh recovery can be added in Phase 4.

### Files to create/update (suggested)
- `src/pages/WorkoutPreviewPage.tsx`
- `src/pages/ActiveSessionPage.tsx`
- `src/features/session/sessionReducer.ts`
- `src/features/session/sessionReducer.test.ts`
- `src/features/session/useSessionTimer.ts`
- `src/features/session/sessionSelectors.ts`
- `src/components/session/*`

### Cursor prompt (phase-specific)
```text
Implement Phase 3 from Implementation.md. Build workout preview and active guided workout player (wireframes 3 and 4) using a reducer/state machine and timestamp-based timer. Support pause/resume, mark done, exercise progress, and work/rest transitions. Add unit tests for timer/reducer logic.
```

### Acceptance criteria
- [ ] User can preview a plan and begin a session.
- [ ] Active session shows form cues, timer, and progress.
- [ ] Pause/resume works without losing phase state.
- [ ] Marking an exercise done advances session progress correctly.
- [ ] Timer remains accurate after short tab throttling (manual check).

## 8. Phase 4 — Rest Flow, Completion, Persistence, and Recovery

### Goal
Complete the end-to-end session flow and make progress/session state durable.

### Inputs / references
- `Architecture.md` sections 8.2-8.4, 9, 10
- `PRD.md` FR-8-13, FR-16, NFR-5-7
- Wireframes: `5._rest_break`, `6._workout_complete_summary`

### Tasks
- [ ] Implement rest state UI (within session route/state):
  - rest countdown
  - next exercise preview
  - `Skip Rest` and `+15s` actions
- [ ] Implement completion screen:
  - workout summary (duration, exercises completed)
  - optional effort rating (lightweight, non-blocking)
  - CTA to view weekly report / return home
- [ ] Add local persistence adapter (`IndexedDB` preferred; `localStorage` fallback for small prefs).
- [ ] Persist `activeSessionSnapshot` on key transitions and `visibilitychange`.
- [ ] Restore active session on app load (resume or safe recovery path).
- [ ] Persist completed session records (date, duration, plan, status, exercise progress).
- [ ] Add "abandon/end session" safe handling (no corrupted active snapshot).

### Files to create/update (suggested)
- `src/features/session/RestBreakPanel.tsx` (or state-rendered section)
- `src/pages/WorkoutCompletePage.tsx`
- `src/services/storage/storageAdapter.ts`
- `src/services/storage/sessionStorage.ts`
- `src/services/storage/sessionStorage.test.ts`
- `src/app/sessionRestore.ts` (or hook)

### Cursor prompt (phase-specific)
```text
Implement Phase 4 from Implementation.md. Add rest-break behavior, completion summary, and local-first persistence. Persist active session snapshots and restore them after refresh. Save completed sessions for reporting. No backend or sign-up.
```

### Acceptance criteria
- [ ] Rest countdown works and supports skip/+15s.
- [ ] Completing a session saves a local session record.
- [ ] Refreshing mid-session restores the active session state safely.
- [ ] Core flow works without account/sign-in.
- [ ] Stored data is limited to preferences/progress/session state (no sensitive health data).

## 9. Phase 5 — Reports, Consistency, and History

### Goal
Make progress visible with a simple weekly report and recent history.

### Inputs / references
- `Architecture.md` sections 5.4, 9.3
- `PRD.md` FR-13-16, Success metrics
- Wireframe: `7._daily_weekly_reports`

### Tasks
- [ ] Build reports screen with Daily/Weekly toggle (as wireframe) or weekly-first layout.
- [ ] Compute and display:
  - days active this week / weekly consistency (FR-14, FR-15)
  - recent workout history (last 7+ sessions) (FR-16)
  - simple streak or active-days indicator (clear, non-gamified)
- [ ] Derive metrics from completed session records (selector functions).
- [ ] Update home dashboard progress snapshot to use real data.
- [ ] Handle empty states (no workouts yet) with encouraging, habit-focused copy.

### Files to create/update (suggested)
- `src/pages/ReportsPage.tsx`
- `src/features/reports/reportSelectors.ts`
- `src/features/reports/reportSelectors.test.ts`
- `src/components/reports/*`

### Cursor prompt (phase-specific)
```text
Implement Phase 5 from Implementation.md. Build the reports screen and wire it to locally persisted completed sessions. Implement selectors for weekly consistency, active-days/streak indicator, and recent history. Update the home dashboard snapshot to use real progress data.
```

### Acceptance criteria
- [ ] Completed sessions appear in history after finishing a workout.
- [ ] Weekly consistency view reflects current-week completions.
- [ ] Home dashboard progress snapshot matches report data.
- [ ] Empty states render without errors.
- [ ] Selector tests cover date-boundary/week calculations.

## 10. Phase 6 — QA Hardening, Accessibility, Performance, and Release

### Goal
Bring the MVP to release quality per PRD release criteria.

### Inputs / references
- `PRD.md` sections 9, 11, 13
- `Architecture.md` sections 11, 13

### Tasks
- [ ] Accessibility pass:
  - keyboard/focus visibility
  - ARIA labels for timer/icon controls
  - color contrast and 48px tap targets
  - semantic headings/landmarks
- [ ] Performance pass:
  - route-level code splitting
  - optimize images/assets
  - verify fast path to "Start Workout"
- [ ] Reliability pass:
  - background/lock screen timer behavior checks
  - refresh recovery checks mid-workout
  - stale/corrupt local snapshot handling
- [ ] UX copy pass:
  - remove unrealistic weight-loss guarantees
  - align goal taxonomy and category labels
  - confirm "no equipment / small space" messaging
- [ ] Add E2E smoke tests (Playwright recommended):
  - onboarding -> start workout
  - complete workout -> report updates
  - refresh mid-session -> restore
- [ ] Run manual mobile QA (iOS Safari/Android Chrome viewport checks).

### Files to create/update (suggested)
- `tests/e2e/*.spec.ts` (if Playwright added)
- `src/components/*` (a11y fixes)
- `src/content/*` (copy/content fixes)
- `README.md` (run/test instructions)

### Cursor prompt (phase-specific)
```text
Implement Phase 6 from Implementation.md. Perform accessibility, performance, and reliability hardening for the MVP. Add smoke tests for the core flows and fix issues needed to satisfy PRD release criteria. Do not add new major features.
```

### Acceptance criteria (release gate)
- [ ] New user can start a no-equipment 15–30 minute workout in under 60 seconds.
- [ ] Full guided session works (form cues, work/rest timers, check-offs).
- [ ] Completed sessions appear in weekly consistency view/history.
- [ ] All MVP exercises are no-equipment and small-space safe.
- [ ] No blocking confusion in setup/timer/completion during usability checks (5 users target).
- [ ] No unrealistic weight-loss guarantee copy.

## 11. Cross-Cutting Implementation Notes

### Data/storage keys (suggested)
- `hfg:userPreferences`
- `hfg:todayPlan`
- `hfg:generatedPlanCache`
- `hfg:activeSessionSnapshot`
- `hfg:completedSessions`

### Recommended scripts
- `npm run dev` — local dev
- `npm run build` — production build
- `npm run test` — unit/component tests
- `npm run lint` — lint checks
- `npm run test:e2e` — E2E smoke tests (Phase 6)
- `npm run validate:content` — content rules check (Phase 1)

### Wireframe gaps to resolve during implementation
- Add duration selection (`15/20/30`) to onboarding (missing in wireframe; required by PRD FR-2).
- Finalize goal taxonomy/copy (`Fat loss` vs `Weight Loss/Weight Gain`) and keep habit-focused messaging.
- Align dashboard categories with final goal taxonomy.
- Keep effort rating optional and non-blocking.
- Treat rest as a session state (not a separate timer-owning route).

## 12. Suggested Build Order (Minimum Path)

If time is tight, implement in this order:
1. Phase 0 (foundation)
2. Phase 1 (types/content/tokens)
3. Phase 2 (onboarding + plan selection)
4. Phase 3 (session player/timer)
5. Phase 4 (persistence + completion)
6. Phase 5 (reports)
7. Phase 6 (hardening)

This gives a usable end-to-end MVP as early as Phase 4, then adds visibility and polish.