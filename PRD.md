# Product Requirements Document (PRD)

## 1. Document Overview

| Field | Details |
|---|---|
| Product name (working) | HomeFit Guided |
| Document status | Draft |
| Sources | `Problemstatement.txt`, `stitch_wireframe_workout_app/` (wireframes + design system) |
| Last updated | 2026-12-29 |
| Primary platform (proposed) | Mobile-friendly web experience |

## 2. Background & Problem Statement

Beginners and busy working adults who want to stay fit from home struggle to start and maintain a consistent daily workout routine. Most fitness apps assume access to gym equipment, require heavy downloads or paid subscriptions, or leave users guessing how to perform and pace each exercise correctly.

As a result, users spend more time searching for suitable workouts than exercising, lose confidence in their form and progress, and frequently drop off within the first few weeks.

### Core pain points
- **Relevance gap:** Existing plans often include running, outdoor drills, or equipment-based exercises that do not fit small indoor spaces and no-equipment constraints.
- **Execution friction:** Text-only workout lists do not clearly show form, pacing, or rest intervals, forcing users to look up videos or count manually.
- **Lack of feedback:** Without a simple way to complete exercises and see weekly consistency, users lose visibility into progress and momentum.

### Current workarounds and why they fail
- **YouTube videos:** Too many choices, fixed pace, and no personal goal matching or built-in tracking.
- **Gym/fitness apps:** Paywalls, equipment assumptions, and onboarding friction.
- **Scattered notes:** No guided timing, no visual form reference, and no progress view.

## 3. Product Goal

Lower the barrier to starting a home workout by giving users an instant, goal-matched, guided no-equipment session they can complete in 15–30 minutes, with simple progress feedback that supports habit consistency.

## 4. Goals & Non-Goals

### Goals (MVP)
1. Help users start an appropriate no-equipment home workout in under 60 seconds.
2. Guide users through each exercise with clear form cues, pacing, and rest timing.
3. Make workout completion and weekly consistency visible with minimal effort.
4. Support short daily sessions (15–30 minutes) that fit small indoor spaces.
5. Improve early habit consistency (Day 7 and Day 30).

### Non-Goals (MVP)
- No gym-equipment-based workouts or machine-specific programs.
- No outdoor/running-required plans.
- No guaranteed weight-loss outcomes (e.g., "lose 2–5 kg/month").
- No complex social network, leaderboards, or community feed.
- No paid subscription requirement to complete a basic daily workout.
- No advanced wearable integrations.
- No personalized nutrition or diet coaching.
- No long-form video library as the primary experience.

## 5. Target Users & Context

### Primary users
- **Busy working professionals:** Limited time, need a quick workout they can start immediately at home.
- **Students:** Budget-conscious, prefer no equipment and no paid plans.
- **Fitness beginners:** Low confidence in form and pacing; need clear guidance.

### Usage context
- **When:** Short daily windows (15–30 minutes), often before/after work or study.
- **Where:** Small indoor space at home (bedroom/living room).
- **Device:** Mobile phone (primary), with desktop usable but not primary.
- **Constraints:** No trainer, no gym setup, no equipment, limited motivation/attention.

## 6. Assumptions & Validation Plan

These assumptions must be validated before expanding scope.

| Assumption | Risk if wrong | Validation method | Success signal |
|---|---|---|---|
| Users drop off mainly due to discovery and execution friction (not only motivation). | Building guided workouts alone may not improve retention. | 5–8 quick user interviews + observe first-session behavior. | Users cite "hard to find/follow" as top blocker; guided session reduces start/complete friction. |
| A 15–30 minute no-equipment session is the right default. | Sessions may feel too short/long, reducing completion. | Prototype tests with 3 duration options. | Majority completes a session and rates duration as "about right." |
| Users can follow workouts with simple visual cues and timers (no long videos required). | Poor form confidence or confusion during workouts. | Usability test on 5 users. | >=80% can complete a session without leaving to search for form videos. |
| Goal-based plans (fat loss, strength, stamina, endurance) improve relevance. | Users may still perceive plans as generic. | A/B or interview comparison of goal-matched vs generic plan. | Higher session start/completion for goal-matched plans. |
| Lightweight progress tracking (check-offs + weekly view) supports consistency. | Tracking may be ignored or feel like overhead. | Usage analytics and follow-up interviews. | Users check off exercises and return in week 1. |

### Key product decision from validation
- **If motivation/habit consistency is the primary blocker:** add lightweight reminders and habit nudges in a later iteration (not required for MVP unless validated as critical).

## 7. User Stories

1. As a beginner, I want to choose my goal so I get a workout that feels relevant to me.
2. As a busy professional, I want to start a 15–30 minute no-equipment workout quickly so I can exercise without planning.
3. As a user in a small room, I want exercises that require no equipment and minimal space so I can actually do them at home.
4. As a beginner, I want clear form guidance for each exercise so I feel confident I'm doing it correctly.
5. As a user, I want built-in pacing and rest timers so I don't have to count manually or switch apps.
6. As a user, I want to mark exercises as complete so I know what I've finished.
7. As a user, I want to see my weekly consistency so I stay motivated by visible progress.
8. As a returning user, I want to quickly repeat or resume a suitable daily session so I can maintain my routine.

## 8. MVP Scope & Functional Requirements

### 8.1 Onboarding / Workout Setup
- **FR-1:** The user can select a primary goal: `Fat loss`, `Strength`, `Stamina`, or `Endurance`.
- **FR-2:** The user can select session duration: `15`, `20`, or `30` minutes (default 20).
- **FR-3:** The user can confirm constraints: `No equipment` and `Indoor/small space` (default on for MVP).
- **FR-4:** The system generates/selects a workout plan that matches the selected goal, duration, and constraints.
- **FR-5:** The user can start the workout from the result screen in one tap/click.

### 8.2 Guided Workout Session
- **FR-6:** Each workout displays an ordered list of exercises with sets/reps or time-based intervals.
- **FR-7:** Each exercise includes a visual form reference (image/illustration/animation) and short plain-language cues.
- **FR-8:** Each exercise includes pacing guidance (e.g., work seconds, reps tempo cue) and rest interval guidance.
- **FR-9:** The session provides a built-in timer for work and rest periods with clear start/pause/resume controls.
- **FR-10:** The user can navigate to previous/next exercise without losing session progress.
- **FR-11:** The user can mark an exercise as completed.
- **FR-12:** The session shows overall progress (e.g., exercise X of Y, time remaining/elapsed).

### 8.3 Progress & Consistency Tracking
- **FR-13:** The system records completed sessions locally or in a user account (implementation choice) with date and duration.
- **FR-14:** The user can view a simple weekly consistency view (days completed in the current week).
- **FR-15:** The user can see a basic streak or "days active this week" indicator (non-gamified, clear).
- **FR-16:** The user can view recent workout history (at least last 7 sessions).

### 8.4 Workout Content Rules
- **FR-17:** All MVP exercises must be no-equipment and suitable for small indoor spaces.
- **FR-18:** Exercise instructions must include safety/modification cues where appropriate (e.g., low-impact option).
- **FR-19:** Content must avoid medical or unrealistic outcome claims; goal labels describe training focus, not guaranteed results.
- **FR-20:** The system should provide enough variety to avoid repeating the exact same session every day for a given goal/duration (minimum viable rotation).

### 8.5 AI Plan Generation & Caching (Token-Saving)
- **FR-21:** When a workout plan is generated (e.g., via Groq LLM), the system must persist the generated plan locally (including plan JSON and metadata).
- **FR-22:** Before calling the LLM, the system must check for a valid cached plan matching the same inputs (goal, duration, constraints, schema/prompt version) and reuse it when available.
- **FR-23:** The system must not regenerate a plan on every app open, page refresh, or home visit when a valid cached/"Today's Plan" already exists.
- **FR-24:** A new LLM generation may occur only when no valid cached plan exists, the user explicitly requests a new variation, or the cached plan is invalid/incompatible.
- **FR-25:** "Today's Plan" must be stored by date so the same plan is shown when the user returns the same day.

## 9. Wireframe-Informed UX Flow (from `stitch_wireframe_workout_app/`)

The provided wireframes define a 7-screen MVP flow. PRD requirements should map to these screens during implementation.

| Screen | Wireframe | Purpose | Key requirements supported |
|---|---|---|---|
| 1. Onboarding / Goal Setup | `1._onboarding_goal_setup/` | Capture goal and start plan setup | FR-1 to FR-5 |
| 2. Home Dashboard / Today's Plan | `2._home_dashboard_today_s_plan/` | Show today's session, categories, quick start, progress snapshot | FR-4, FR-5, FR-14, FR-15 |
| 3. Workout Detail / Preview | `3._workout_detail_preview/` | Preview exercises, duration/rest, and begin session | FR-6, FR-8, FR-17 |
| 4. Active Guided Workout Player | `4._active_guided_workout_player/` | Guide exercise execution with timer and completion control | FR-7 to FR-12 |
| 5. Rest Break | `5._rest_break/` | Show rest countdown and next exercise; allow skip/add time | FR-8, FR-9, FR-10 |
| 6. Workout Complete Summary | `6._workout_complete_summary/` | Confirm completion and capture lightweight effort feedback | FR-13, FR-14 |
| 7. Daily & Weekly Reports | `7._daily_weekly_reports/` | Show consistency, streak/active days, and recent history | FR-13 to FR-16 |

### Wireframe notes / gaps to resolve
- **Goal taxonomy mismatch:** Wireframe onboarding shows `Weight Loss`, `Weight Gain`, `Strength`, `Stamina`, `Endurance`; PRD problem framing favors habit/fitness goals (`Fat loss`, `Strength`, `Stamina`, `Endurance`). Final copy must avoid weight-guarantee language and should be validated.
- **Duration selection missing in wireframe:** PRD requires 15/20/30-minute selection (FR-2), but onboarding wireframe currently shows goals only. Add duration selector in setup.
- **Category labels include "Weight Loss":** Home dashboard categories should align with finalized goal taxonomy and no-guarantee messaging.
- **Effort feedback screen:** Wireframe includes post-workout effort rating; useful for tuning plans but should remain optional and lightweight.
- **Design direction available:** `workout_design_system.md` provides visual tokens (color, typography, spacing, components) and should guide implementation consistency.

## 9. Non-Functional Requirements

- **NFR-1 (Performance):** Initial load should feel fast on mobile connections; user can reach a startable workout within 60 seconds.
- **NFR-2 (Usability):** A first-time user can start and complete a session without external instructions.
- **NFR-3 (Accessibility):** UI supports readable text, sufficient contrast, large tap targets, and timer controls usable on mobile screens.
- **NFR-4 (Responsiveness):** Works on common mobile viewport sizes first; desktop is supported.
- **NFR-5 (Reliability):** Timer and session progress remain accurate during a normal session; accidental refresh should not fully lose active progress where feasible.
- **NFR-6 (Privacy):** Collect only minimum data needed for progress tracking; no sensitive health data required for MVP.
- **NFR-7 (Availability):** Core workout flow should be usable without mandatory sign-up.

## 10. User Experience & Content Requirements

### UX principles
- **Instant start:** Minimize choices before the first workout.
- **Clarity over volume:** Fewer, well-explained exercises are better than large catalogs.
- **Guided execution:** Show what to do, how to do it, and how long to do/rest.
- **Visible momentum:** Make completion and weekly consistency easy to see.

### Content requirements
- Plain-language exercise names and cues.
- Form guidance includes start position, movement, and common mistake to avoid.
- Rest periods are explicit and timed.
- Modifications included for beginner/low-impact needs.
- Session copy uses habit-focused language ("build consistency", "complete today's session") rather than weight-loss guarantees.

## 11. Success Metrics

### Primary (habit consistency)
- **Day-7 consistency rate:** % of new users who complete at least 3 sessions in first 7 days.
- **Day-30 consistency rate:** % of new users who complete at least 8 sessions in first 30 days.
- **First-session completion rate:** % of users who start a workout and complete it.

### Secondary (friction reduction)
- **Time to start workout:** Median time from landing/opening to workout start.
- **Session completion without app switching:** % of sessions completed without leaving for external form lookup (measured via self-report in testing; proxy via behavior in analytics where possible).
- **Weekly active return rate:** % of users returning on 2+ separate days in a week.

### Guardrail metrics
- **Workout abandonment point:** Where users drop (setup, mid-session, before completion).
- **Confusion signals:** Timer resets, repeated pauses, or early exits on specific exercises.

## 12. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Real blocker is motivation, not execution friction | MVP may not improve retention | Validate with interviews before building reminders/complex features; keep scope focused on friction reduction. |
| Users distrust plans due to unrealistic claims | Reduced trust and retention | Use goal-aligned, habit-focused messaging; no weight-loss guarantees. |
| Exercise guidance is unclear without video | Poor confidence, drop-off mid-session | Use clear visuals and cues; test comprehension in usability sessions. |
| Too much setup before workout | Users abandon before starting | Limit setup to goal + duration + defaults; one-tap start. |
| Progress tracking feels like overhead | Low engagement with tracking | Auto-record completion where possible; keep manual actions minimal. |
| Content repetition causes boredom | Week-2 drop-off | Add small rotation/variations per goal and duration. |

## 13. Release Criteria (MVP)

MVP is ready for release when:
1. A new user can select a goal and start a no-equipment 15–30 minute workout in under 60 seconds.
2. A user can complete a full guided session with form cues, work/rest timers, and exercise check-offs.
3. Completed sessions appear in a weekly consistency view.
4. All MVP exercises meet no-equipment, small-space constraints.
5. Usability testing (at least 5 target users) shows no blocking confusion in setup, timer use, or exercise completion.
6. Copy and content contain no unrealistic weight-loss guarantees.

## 14. Open Questions

- Should MVP require an account, or use local-only progress storage with optional sign-in later?
- What is the minimum exercise content set needed for 2 weeks of non-repetitive sessions per goal?
- Do users need audio cues (beeps/voice) in MVP, or are visual timers sufficient?
- Should reminders be included in V1 if validation shows motivation is the main blocker?
- What level of form media (static illustration vs. short looping animation) gives the best comprehension for beginners?
