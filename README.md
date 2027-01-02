# HomeFit Guided

Mobile-first, no-equipment, small-space home workouts with no sign-up. React + TypeScript + Vite + Tailwind CSS, local-first storage, and AI-generated plans powered by Groq (with local caching so plans are reused instead of regenerated every session).

## Quick start

```bash
npm install
cp .env.example .env   # set GROQ_API_KEY in .env
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

### Environment variables

- `GROQ_API_KEY` — read only server-side by the Vite dev proxy and `server.mjs` (`/api/groq`), never bundled into browser code.
- `VITE_GROQ_MODEL` (optional) — model override (default `llama-3.1-8b-instant`).
- `GROQ_API_BASE` (optional, production server only) — upstream base URL (default `https://api.groq.com`).

**Important:** Never commit `.env`. Rotate any API key that was shared in chat or exposed elsewhere.

## Token-saving plan caching

- Preferences, today's plan reference, and plan cache are stored locally (`hfg:todayPlan`, `hfg:generatedPlanCache`, `hfg:userPreferences`).
- Today's plan is reused when the date and request match.
- Groq is only called when there is no valid cached plan for the request, or when the user taps **Generate New Variation**.
- If Groq is unreachable or returns invalid content, the app falls back to a cached plan or bundled safe offline plan.

## Goals & styles

- Goals: Fat loss, Strength, Stamina, Endurance, Martial arts basics (shadow practice), and **Basketball workout**.
- Martial arts basics offers two style options: Boxing and Muay Thai.
- **Basketball workout** offers two style options (both labeled **Basketball workout** with distinct internal emphases): one prioritizes footwork & balance and bodyweight strength, the other prioritizes Acceleration (first step) and Deceleration (braking & re-acceleration). Every Basketball plan includes all four categories — footwork and balance, strength training, Acceleration (first step), and Deceleration (braking & re-acceleration) — with bodyweight-only drills that need no ball, hoop, or equipment and fit in a small home space.
- Basketball plans are available in 15, 20, and 30 minutes, for Groq-generated, cached, and offline fallback flows.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with `/api/groq` proxy |
| `npm run build` | Type-check (`tsc -b`) + production build |
| `npm run preview` | Preview production build locally |
| `npm start` | Serve `dist/` with SPA fallback + `/api/groq` server-side proxy (`node server.mjs`) |
| `npm run test` | Run unit/component tests with Vitest |
| `npm run test:e2e` | Run Playwright E2E smoke tests (mobile viewport, mocked Groq API) |
| `npm run lint` | Run ESLint |
| `npm run validate:content` | Validate bundled fallback plans against safety/content rules |
| `npm run generate:media` | Regenerate all exercise `.svg` (SMIL vector) and `.gif` assets into `public/media/exercises/` |

### E2E setup (Playwright)

Install the Chromium test browser once if needed:

```bash
npx playwright install chromium
npm run test:e2e
```

E2E tests intercept `/api/groq/**` with deterministic responses, so they do **not** spend Groq tokens and run offline.

## Local storage keys

- `hfg:userPreferences` — goal, duration, optional martial arts style, optional basketball style
- `hfg:todayPlan` — today's plan reference
- `hfg:generatedPlanCache` — cached generated plans by request key
- `hfg:activeSessionSnapshot` — in-progress session for refresh recovery
- `hfg:completedSessions` — completed session records for weekly reports
- `hfg:libraryProgress` — personalized exercise IDs, completed library exercises, goals, and active days

Persistence uses IndexedDB (`homefit-guided` DB, `kv` store) with `localStorage` fallback for plans/sessions; library progress uses `localStorage`.

## Profile, health report & BMI calculator

- The profile icon at the top right of Home, Reports, My Workouts, and profile pages shows your uploaded photo (or a default avatar) and opens `/profile`.
- `/profile` stores your name, age, weight, height, metric/imperial units, and an optional downscaled profile photo locally (`workout_profile` in `localStorage`). BMI is auto-calculated from weight and height and displayed immediately alongside its WHO category and healthy weight range.
- `/profile/health-report` combines your BMI, profile vitals, weekly workout consistency, streak, and body-impact chart.
- `/profile/bmi-calculator` recalculates BMI live and can save measurements back to your profile.

## JSON exercise library & personal progress

- `public/exercises.json` is the single runtime source for 93 exercises (15 categories, Easy/Moderate/Difficult levels, `gif_path`), with matching looping GIFs in `vector_gifs/`. Exercise data is never duplicated in JS: the app fetches the JSON, derives filter options from `categories` / `difficulty_tiers`, and resolves `gif_path` relative to the JSON URL.
- **Active Session → Use Workout Library** toggles the player to JSON-driven mode with Category and Level filters, rendering each exercise's `gif_path` in the main demo, form-cues reference, and filtered exercise strip. Marking an exercise done records it in `hfg:libraryProgress`.
- **`/personalized` (My Workouts)** provides:
  - A Personalized Exercises list: add/remove any library exercise; each exercise and all 15 categories show SVG completion rings. Adding an exercise to Personalized also contributes to its category ring (with a `★` count), its body-chart zones, and the unified daily streak.
  - A body impact chart shaded from performed and personalized exercise categories/tags.
  - Settable goals with completion rings and an always-available "Recommended for you right now" workout built from personalized picks and the least-complete category.
  - An open-ended "Ask for a Workout" prompt that sends the user's request plus the JSON library catalog to Groq and returns library exercise IDs and rationale; offline/without a key it falls back to a local recommender.
  - A daily streak and 7-day dots shared with Home and Reports (combining library completions, generated session history, and legacy workout history).
- The service worker dynamically precaches built JS chunks and caches `.json`/`.gif` library files on first fetch; library GIFs (~8.8 MB) are intentionally runtime-cached rather than precached.

## Exercise & workout visual art

- 70 distinct full-body movement animations (standing, strength, floor, boxing & Muay Thai shadow practice, and no-equipment home Basketball workout) are defined by a shared keyframe engine in `src/content/exerciseMedia/motionCore.mjs` and mapped from exercise IDs, names, cues, and goal/style via `catalog.mjs` (`resolveMotionSlug`).
- Every motion produces two synchronized looping assets in `public/media/exercises/<slug>.gif` (true raster GIF, infinite loop, shared 256-color palette) and `<slug>.svg` (SMIL-animated vector SVG), generated by `scripts/generate-exercise-media.mjs` (`npm run generate:media`). Regenerate them whenever motion keyframes change.
- `resolveExerciseMedia` / `enrichPlanVisuals` assign `visual.src` automatically on plan generation, cache save/read, fallback plans, and active session restore — so already-cached plans and legacy `placeholder.svg` references render real movement art automatically without extra Groq calls.
- UI surfaces:
  - **Home**: "Today's Plan" move preview grid of looping GIF demonstrations.
  - **Workout Preview**: workout-level `WorkoutArtHero` with inline vector animation, Vector/GIF toggle, play/pause, auto-cycling movement preview, plus per-exercise GIF thumbnails, focus cues, and form cues.
  - **Active Session**: above-the-fold `ExerciseAnimation` (inline RAF-driven vector player synced to session pause/resume, plus GIF mode) with the timer beside it; the Form cues card also shows a looping GIF reference; rest periods show an animated preview of the next exercise.
  - Reduced motion (`prefers-reduced-motion: reduce`) pauses inline vector playback and auto-cycling by default.

## Accessibility & reliability notes

- Timestamp-based timers (`Date.now` + end timestamps) so tab throttling or lock screen does not desynchronize the workout.
- Active session snapshot persisted on transitions and on `visibilitychange` / `beforeunload`; restored on session refresh with expired-phase clamping.
- 48px primary tap targets, visible keyboard focus rings, `aria-pressed`/`role="progressbar"` semantics, live timer labels, and `prefers-reduced-motion` support.
- Route-level code splitting via `React.lazy` keeps initial bundles small.

## Deploying to Render (Web Service)

| Setting | Value |
| --- | --- |
| Root Directory | `.` (repository root) |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/` |

Environment variables: `GROQ_API_KEY` (required for AI-generated plans; the app falls back to bundled plans without it) and optionally `VITE_GROQ_MODEL`. `PORT` is injected by Render. `server.mjs` has zero runtime dependencies and keeps `GROQ_API_KEY` server-side.

## Manual mobile QA checklist (iOS Safari / Android Chrome)

1. Open in narrow mobile viewport (e.g., 390×844) and complete onboarding (goal, optional style sub-selector, and 15/20/30 min); for Basketball workout, verify both style options read "Basketball workout" and render animated art.
2. Confirm **Start Workout** is reachable quickly and plan is cached on return to Home.
3. Start a session: test Pause/Resume, Mark Done, Previous/Next, Skip Rest, and +15s Rest.
4. Lock screen or background the tab for ~30s during a timed exercise and confirm remaining time is accurate on return.
5. Refresh mid-session and confirm active session state restores safely.
6. Complete a workout, rate effort optionally, and confirm Reports weekly consistency and recent history update.
7. Open **My Workouts** (`/personalized`): add an exercise to Personalized, confirm its category ring, body chart, and streak update, set a goal, ask for a workout, start it, and verify the same streak appears on Reports.
