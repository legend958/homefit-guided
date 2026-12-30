# Architecture Document

## 1. Purpose

This document defines the MVP technical architecture for **HomeFit Guided** (working name), based on:
- `PRD.md` (product requirements)
- `Problemstatement.txt` (problem framing)
- `stitch_wireframe_workout_app/` (wireframes and `workout_design_system.md`)

The architecture is designed to support a mobile-friendly, no-equipment, guided home workout experience that users can start quickly and complete in 15–30 minutes.

## 2. Architecture Goals

The architecture must support the PRD goals and constraints:

- **Fast start:** user can reach a startable workout within 60 seconds (NFR-1).
- **Mobile-first:** optimized for small phone screens; desktop usable (NFR-4).
- **No mandatory sign-up:** core workout flow works without an account (NFR-7).
- **Guided execution:** clear form cues, pacing/rest guidance, and reliable timers (FR-6 to FR-12).
- **Progress visibility:** local completion history and weekly consistency view (FR-13 to FR-16).
- **Privacy-minimal:** collect only data needed for progress tracking (NFR-6).
- **Resilient sessions:** active session/timer state should survive refresh where feasible (NFR-5).
- **Simple MVP delivery:** low operational complexity, easy to iterate on content and UX.

## 3. Recommended MVP Architecture (Summary)

**Recommendation:** Build a **client-side, mobile-first web app (SPA)** with **local-first persistence** and **cached AI-generated workout plans** (Groq).

### Why this fits the MVP
- No account required for core flow (supports no-signup and fast delivery).
- Local storage supports progress tracking with minimal data collection.
- Session state can be persisted locally to handle refresh/interruptions.
- AI generation can produce goal/duration-matched plans, while caching prevents repeat token usage.
- Clear upgrade path to optional backend sync, accounts, reminders, analytics, and a secure server-side LLM proxy.

### High-level components
- **UI app (browser):** onboarding, plan preview, guided session player, reports.
- **Workout generation service (Groq):** generates a structured workout plan from user inputs (goal, duration, constraints).
- **Plan cache / content store (local):** stores generated plans and reuses them to avoid regenerating on every visit.
- **Session engine (client):** timer/state machine for work/rest/progress.
- **Local persistence layer:** stores preferences, today's plan, generated plans, active session, completed sessions.
- **Static hosting/CDN:** serves app shell, JS/CSS, images/animations.

## 4. System Context

```mermaid
flowchart LR
    U[User on mobile browser] --> A[HomeFit Guided Web App]
    A --> S[(Browser Storage\nlocalStorage / IndexedDB)]
    A --> H[Static Hosting / CDN]
    A -->|generate plan request| G[Groq LLM API]
    G -->|structured workout JSON| A

    A -. future .-> B[Optional Backend API / LLM Proxy]
    B -. future .-> D[(User/Progress DB)]
    B -. future .-> G
```

**MVP boundary:** browser app + local storage + Groq API for workout generation. Generated plans are cached locally so repeat visits do not consume tokens.

**Security note:** For production, do not expose the Groq API key in client-side code. Use a small serverless proxy/backend that holds the key and enforces rate limits. The local `.env` is for development only and must not be committed.

## 5. Frontend Architecture

### 5.1 Proposed stack
- **Language:** TypeScript
- **UI framework:** React (Vite) or equivalent component framework
- **Routing:** client-side router (React Router)
- **Styling:** Tailwind CSS or CSS variables mapped to `workout_design_system.md` tokens
- **State management:** React state + reducer/context for MVP; lightweight store (e.g., Zustand) if needed
- **Build/output:** static bundle deployable to CDN/static host

> Note: The wireframes are static HTML prototypes. The production app should preserve the flow and design tokens but implement real stateful behavior (timers, persistence, plan selection).

### 5.2 Screen/route mapping (from wireframes)

| Wireframe | Proposed route | Purpose | PRD mapping |
|---|---|---|---|
| `1._onboarding_goal_setup` | `/onboarding` | Goal + duration setup (and defaults) | FR-1 to FR-5 |
| `2._home_dashboard_today_s_plan` | `/home` | Today's plan, categories, progress snapshot | FR-4, FR-5, FR-14, FR-15 |
| `3._workout_detail_preview` | `/workout/:planId` | Plan preview and exercise list | FR-6, FR-8, FR-17 |
| `4._active_guided_workout_player` | `/workout/:planId/session` | Active exercise, timer, completion controls | FR-7 to FR-12 |
| `5._rest_break` | `/workout/:planId/session` (rest state) | Rest countdown, next exercise, skip/add time | FR-8, FR-9, FR-10 |
| `6._workout_complete_summary` | `/workout/:planId/complete` | Completion summary + optional effort feedback | FR-13, FR-14 |
| `7._daily_weekly_reports` | `/reports` | Weekly consistency and recent history | FR-13 to FR-16 |

**Implementation note:** Model the rest screen as a **state within the session player** (not a separate timer-owning page) to avoid timer/reset bugs and preserve session continuity.

### 5.3 UI module structure (proposed)

```text
src/
  app/                # app shell, routes, providers
  pages/              # route-level screens
  components/         # reusable UI components
  features/
    onboarding/
    plan/
    session/
    reports/
  content/            # workout catalog (JSON/TS)
  domain/             # types, selectors, validation rules
  services/
    storage/          # local persistence adapters
    analytics/        # no-op/event interface (MVP)
  utils/              # time, formatting, ids
```

### 5.4 Key UI components
- `GoalSelector` (goal chips)
- `DurationSelector` (15/20/30)
- `TodayPlanCard` (start CTA + plan metadata)
- `WorkoutPreviewList` (ordered exercises)
- `ExerciseGuideCard` (visual + cues + common mistake + modification)
- `TimerRing` / `CountdownDisplay`
- `SessionControls` (pause/resume, previous/next, mark done, skip rest, add time)
- `ProgressSummary` (exercise X of Y, elapsed/remaining)
- `WeeklyConsistencyChart` and `RecentHistoryList`

## 6. Domain Model

### 6.1 Core entities

```ts
type Goal = "fat_loss" | "strength" | "stamina" | "endurance";

type DurationMinutes = 15 | 20 | 30;

interface WorkoutPlan {
  id: string;
  goal: Goal;
  durationMinutes: DurationMinutes;
  title: string;
  level: "beginner";
  equipment: "none";
  environment: "indoor_small_space";
  rounds: number;
  restBetweenExercisesSec: number;
  exercises: PlanExercise[];
}

interface PlanExercise {
  exerciseId: string;
  order: number;
  workType: "timed" | "reps";
  workSeconds?: number;      // for timed
  reps?: number;             // for reps
  restSeconds: number;
}

interface Exercise {
  id: string;
  name: string;
  bodyArea: string;
  visual: { type: "illustration" | "animation" | "image"; src: string; alt: string };
  cues: string[];            // plain-language form cues
  commonMistake: string;
  modifications: string[];   // beginner/low-impact options
  safetyNotes?: string[];
}

interface SessionRecord {
  id: string;
  planId: string;
  goal: Goal;
  durationMinutes: DurationMinutes;
  startedAt: string;         // ISO
  completedAt?: string;      // ISO
  status: "active" | "completed" | "abandoned";
  effortRating?: "easy" | "just_right" | "hard";
  exerciseProgress: Array<{
    exerciseId: string;
    status: "pending" | "completed" | "skipped";
    elapsedSeconds?: number;
  }>;
}
```

### 6.2 Content rules (enforced by validation)
- Every plan/exercise used in MVP must be `equipment = none` and `indoor_small_space` safe.
- Every exercise must include cues, a common-mistake note, and at least one modification (FR-18).
- Goal labels/content must avoid guaranteed weight-loss outcomes (FR-19).

## 7. Workout Selection & Rotation

### 7.1 MVP approach (AI-generated + cached)
Use the Groq LLM to generate a workout plan from user inputs, then **cache and reuse** the plan locally to avoid repeated token usage.

**Inputs:** goal, duration, constraints (`noEquipment=true`, `smallSpace=true`), optional fitness level (`beginner` default)

**Selection/generation flow:**
1. Build a cache key from normalized inputs (e.g., `goal + duration + constraints + schemaVersion`).
2. Check local plan cache for a valid matching plan.
3. If a valid cached plan exists, reuse it (no LLM call).
4. If not cached (or user explicitly requests a new variation), call Groq to generate a structured workout plan.
5. Validate the generated plan against local schema/rules (no equipment, small-space safe, required cues/modifications, safe durations).
6. Save the validated plan to local cache and persist it as "Today's Plan" for the day.
7. On future visits, load "Today's Plan" (and cached plans) from local storage; do not regenerate automatically.

### 7.2 Caching rules (token-saving)
- **Primary rule:** never regenerate a plan automatically when a valid cached plan already exists for the same inputs/day.
- **Cache key:** `goal|duration|equipment:none|space:small|level:beginner|v1` (include prompt/schema version so old plans can be invalidated safely).
- **Today's Plan:** persisted per date (e.g., `YYYY-MM-DD`) so reopening the app shows the same plan.
- **Manual regeneration only:** provide a "Generate new variation" action; this is the only normal path that triggers a new LLM call.
- **Fallback:** if Groq call fails, reuse last cached plan for same inputs; if none exists, use a small bundled fallback template.
- **Prompt/schema versioning:** bump version when prompt or JSON schema changes to avoid parsing mismatches.

### 7.3 Generated plan contract (Groq)
The LLM should return JSON only (no markdown) matching the app's schema.

Required fields:
- plan metadata (`id`, `goal`, `durationMinutes`, `title`, `equipment`, `environment`, `estimatedDuration`)
- ordered exercises (`name`, `workType`, `workSeconds`/`reps`, `restSeconds`)
- guidance (`cues`, `commonMistake`, `modification`, optional `safetyNote`)

Example prompt instruction (implementation detail):
- "Generate a no-equipment, small-space beginner workout for [goal] in [duration] minutes. Return valid JSON matching this schema..."

### 7.4 Catalog organization (fallback + assets)
```text
src/content/
  fallbackPlans/      # small offline fallback templates
  exerciseMedia/      # icons/illustrations/animations used by UI
  schema/             # workout JSON schema / validators
```

Generated plans are stored in local persistence (not bundled). A local validator must reject plans that violate constraints before they are saved.

## 8. Session & Timer Engine

The session player is the most reliability-sensitive part of the MVP.

### 8.1 State model
Use a reducer/state machine with explicit states:

- `idle` (no active session)
- `ready` (preview loaded)
- `work_active`
- `rest_active`
- `paused` (stores which phase was paused)
- `completed`
- `abandoned` (optional/internal)

Core events: `START_SESSION`, `TICK`, `PAUSE`, `RESUME`, `MARK_DONE`, `NEXT_EXERCISE`, `START_REST`, `SKIP_REST`, `ADD_REST_TIME`, `COMPLETE_SESSION`, `RESTORE_SESSION`.

### 8.2 Timer design (drift-resistant)
- Do **not** rely on incrementing a counter only from `setInterval`.
- Store phase timing as timestamps:
  - `phaseStartedAtMs`
  - `phaseDurationMs`
  - `phaseEndsAtMs` (or derive)
  - `remainingMs` when paused
- On each tick/UI refresh, compute remaining time from `Date.now()`.
- Use `setInterval` (e.g., 250–1000ms) or `requestAnimationFrame` for display updates; source of truth is wall-clock math.

This reduces drift when the tab is throttled or the phone sleeps briefly.

### 8.3 Refresh/interrupt recovery (NFR-5)
Persist an `activeSessionSnapshot` on:
- session start
- pause/resume
- exercise completion/transition
- rest start/skip/add-time
- app visibility change (`visibilitychange`) / `beforeunload` (best effort)

On app load:
1. Read `activeSessionSnapshot`.
2. If none, show normal home flow.
3. If active and not expired, restore current phase and recompute remaining time.
4. If phase elapsed while away, advance deterministically (e.g., move work -> rest or rest -> next exercise) or prompt "Resume / End session" when ambiguity affects UX.

### 8.4 Session UX behaviors
- Mark exercise done (manual check-off) advances progress (FR-11).
- Previous/next navigation preserves completed status where possible (FR-10).
- Rest screen supports `Skip Rest` and `+15s` (wireframe-aligned).
- Overall progress shows exercise X of Y and elapsed/remaining (FR-12).

## 9. Data Persistence (Local-First)

### 9.1 Storage choice
- **MVP default:** browser storage, no account.
- **Recommended:** `IndexedDB` for session history/active snapshots (structured data, larger capacity).
- **Acceptable for small values:** `localStorage` for preferences (goal, duration, UI flags).

A small storage adapter interface should abstract the underlying mechanism:

```ts
interface StorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}
```

### 9.2 Stored data (minimum)
- `userPreferences`: goal, duration, constraints, lastSelectedAt
- `todayPlan`: selected plan id + date (or cache key) for the current day
- `generatedPlanCache`: cached AI-generated plans keyed by normalized inputs (goal/duration/constraints/schema version), including generated JSON and metadata
- `activeSessionSnapshot`: current in-progress session state
- `completedSessions`: recent/full local history (at least last 7 sessions required)

No sensitive health data, no location, no contacts. Optional effort rating is stored as simple session feedback.

### 9.3 Derived metrics
Weekly consistency, streak/"days active this week", and recent history are derived from `completedSessions` at read time (or cached locally). This keeps stored data simple and auditable.

## 10. Analytics & Observability (Privacy-Minimal)

MVP can ship with a no-op analytics interface and local debug logging. If enabled later, track only product events needed for PRD metrics:

- `onboarding_completed` (goal, duration)
- `workout_started` (planId, goal, duration)
- `workout_completed` (duration, elapsed, exercises completed)
- `workout_abandoned` (step/phase)
- `exercise_skipped` / `rest_skipped`
- `time_to_start_workout`

**Guardrails:** no PII required; avoid third-party trackers by default for MVP.

## 11. Non-Functional Architecture Decisions

### 11.1 Performance (NFR-1)
- Static asset delivery via CDN.
- Route-level code splitting (reports/session can load on demand).
- Optimize images/illustrations and use lightweight SVG/Lottie where appropriate.
- Preload "Today's Plan" data on home load.
- Keep onboarding minimal (goal + duration + start).

### 11.2 Accessibility (NFR-3)
- Semantic HTML for buttons, forms, progress, and navigation.
- Visible focus states and keyboard operability.
- ARIA labels for timer controls and icon-only buttons.
- Minimum 48px touch targets (per design system).
- Color contrast aligned with design tokens.

### 11.3 Reliability (NFR-5)
- Timestamp-based timer engine.
- Persisted active session snapshot.
- Deterministic restore rules after refresh/backgrounding.

### 11.4 Privacy & security (NFR-6, NFR-7)
- No account required for MVP.
- Local-only progress data by default.
- No sensitive health/medical data collection.
- Clear "Reset local data" option in a later settings surface (recommended).
- Serve over HTTPS in production.

## 12. Deployment Architecture

### 12.1 MVP deployment
- Build static frontend bundle (`dist/`).
- Host on static platform/CDN (e.g., Vercel, Netlify, GitHub Pages, Azure Static Web Apps).
- Cache static assets aggressively; use versioned filenames.

### 12.2 Environments
- **Local dev:** Vite dev server
- **Preview/staging:** PR preview deployments for UX/content QA
- **Production:** static hosting with HTTPS

No database, no API server, no auth provider required for MVP.

## 13. Testing Strategy

### 13.1 Automated tests
- **Unit tests**
  - plan selection/rotation logic (FR-4, FR-20)
  - timer state machine and timestamp math (FR-9, NFR-5)
  - weekly consistency/history aggregation (FR-13 to FR-16)
  - content validation rules (FR-17 to FR-19)
- **Component/integration tests**
  - onboarding flow (goal + duration + start)
  - session controls (pause/resume/mark done/skip rest)
  - restore active session after reload
- **End-to-end tests**
  - first-time user starts workout in < 60s path
  - complete a full session and see weekly report update
  - refresh mid-session and resume

### 13.2 Manual QA / usability
- Mobile viewport checks (common iOS/Android sizes)
- Timer behavior under background/lock/unlock scenarios
- Accessibility audit (Lighthouse/axe) and keyboard/tap target review
- Usability test with at least 5 target users (per PRD release criteria)

## 14. Future Extensions (Post-MVP)

These align with PRD open questions and validation outcomes:

- **Optional account + sync:** backend API + auth + cloud progress storage.
- **Reminders/habit nudges:** only if validation shows motivation is primary blocker.
- **Audio cues:** beeps/voice guidance for work/rest transitions.
- **Richer media:** short looping animations for form guidance.
- **Adaptive plans:** progression based on completion/effort feedback.
- **Content CMS:** manage exercise catalog without code deploys.

## 15. Open Decisions (Architecture-Impacting)

1. **Goal taxonomy finalization:** resolve `Fat loss` vs `Weight Loss/Weight Gain` shown in wireframes; keep messaging habit-focused and non-guaranteed.
2. **Duration selector placement:** wireframe onboarding must be updated to include 15/20/30 minutes (required by FR-2).
3. **Progress storage for MVP:** local-only (recommended) vs optional sign-in.
4. **Form media format:** static illustration vs short looping animation.
5. **Audio cues in MVP:** include or defer.
6. **Reminders in V1:** include only if validation supports motivation-drop-off hypothesis.

## 16. MVP Architecture Acceptance Checklist

- [ ] User can select goal + duration and start a no-equipment workout quickly.
- [ ] Session timer supports work/rest/pause/resume and is timestamp-based.
- [ ] Active session state is persisted and recoverable after refresh.
- [ ] Completed sessions are stored locally and power weekly/report views.
- [ ] Workout content is constrained to no-equipment, small-space exercises.
- [ ] No account is required for core flow.
- [ ] UI follows the wireframe flow and design system tokens.