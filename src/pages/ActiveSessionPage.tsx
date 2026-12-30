import { useEffect, useMemo, useReducer, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Card, PageHeader, ProgressBar, TimerRing } from "@/components/ui";
import { ExerciseAnimation, ExerciseGifThumbnail } from "@/components/exercise/ExerciseAnimation";
import { enrichPlanVisuals, resolveExerciseMedia } from "@/content/exerciseMedia";
import { getPlanById } from "@/features/plan/planService";
import { getTodayPlan } from "@/services/storage/planCacheStorage";
import { formatDateKey } from "@/utils/date";
import { goalDisplayLabel } from "@/utils/labels";
import type { WorkoutPlan } from "@/domain/types";
import { initialSessionState, type SessionState } from "@/features/session/sessionTypes";
import { clearActiveSession, loadActiveSession, saveActiveSession } from "@/utils/storage.js";
import { sessionReducer } from "@/features/session/sessionReducer";
import { useSessionTimer } from "@/features/session/useSessionTimer";
import { useWakeLock } from "@/features/session/useWakeLock";
import {
  formatSeconds,
  getCompletedCount,
  getCurrentExercise,
  getElapsedSeconds,
  getPhaseRemainingSeconds,
  getProgressPercent,
} from "@/features/session/sessionSelectors";
import {
  clearActiveSessionSnapshot,
  getActiveSessionSnapshot,
  saveActiveSessionSnapshot,
} from "@/services/storage/sessionStorage";
import { normalizeSessionStateAfterRestore } from "@/features/session/sessionRestore";
import {
  filterMasterExercises,
  loadMasterExerciseLibrary,
  resolveGifUrl,
  toLibraryPlan,
  MASTER_EXERCISES_URL,
  type MasterExerciseLibrary,
} from "@/features/workoutLibrary/masterExercises";
import { loadLibraryProgress, recordCompletedExercise, saveLibraryProgress } from "@/features/workoutLibrary/progressStore";
import { getInitialLevel, type SelectedLevel } from "@/features/workoutLibrary/levelOptions";
import { LevelFilter } from "@/features/workoutLibrary/LevelFilter";

type LibraryNavState = {
  libraryExerciseIds?: string[];
  libraryTitle?: string;
  librarySourceUrl?: string;
} | null;

export function ActiveSessionPage() {
  const { planId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const libraryNav = (location.state as LibraryNavState) ?? null;
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [state, dispatch] = useReducer(sessionReducer, initialSessionState);
  const [tickNow, setTickNow] = useState(Date.now());
  const [restored, setRestored] = useState(false);

  // Optional library mode: exercises come straight from ./master_exercises.json.
  const [library, setLibrary] = useState<MasterExerciseLibrary | null>(null);
  const [libraryMode, setLibraryMode] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [category, setCategory] = useState("ALL");
  const [level, setLevel] = useState<SelectedLevel>(getInitialLevel);
  const [customIds, setCustomIds] = useState<string[] | null>(libraryNav?.libraryExerciseIds ?? null);
  const [customTitle, setCustomTitle] = useState<string | null>(libraryNav?.libraryTitle ?? null);

  useEffect(() => {
    if (!libraryNav?.libraryExerciseIds?.length) return;
    let mounted = true;
    void loadMasterExerciseLibrary(undefined, libraryNav.librarySourceUrl || MASTER_EXERCISES_URL)
      .then((data) => {
        if (!mounted) return;
        setLibrary(data);
        setLibraryMode(true);
      })
      .catch((e) => { if (mounted) setLibraryError(e instanceof Error ? e.message : "Could not load workout library."); });
    return () => { mounted = false; };
  }, [libraryNav]);

  const filteredLibraryExercises = useMemo(() => {
    if (!library) return [];
    if (customIds) {
      const byId = new Map(library.exercises.map((ex) => [ex.id, ex]));
      return customIds.map((id) => byId.get(id)).filter((ex): ex is NonNullable<typeof ex> => Boolean(ex));
    }
    return filterMasterExercises(library.exercises, { category, level: level === "All" ? "ALL" : level });
  }, [library, category, level, customIds]);

  const libraryPlanTitle = customTitle
    ?? `${category === "ALL" ? "All categories" : category} • ${level === "All" ? "All levels" : level}`;
  const libraryPlan = useMemo(
    () => (library ? toLibraryPlan(filteredLibraryExercises, library.sourceUrl, libraryPlanTitle) : null),
    [library, filteredLibraryExercises, libraryPlanTitle],
  );

  useEffect(() => {
    if (!libraryMode || !libraryPlan) return;
    dispatch({ type: "START_SESSION", plan: libraryPlan, nowMs: Date.now() });
  }, [libraryMode, libraryPlan]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const byId = planId ? await getPlanById(planId) : null;
      const resolved = byId ?? (await getTodayPlan(formatDateKey()));
      if (!mounted) return;
      setPlan(resolved);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [planId]);

  // Restore active snapshot (refresh recovery) before starting a new session.
  useEffect(() => {
    if (libraryMode || !plan || restored) return;
    let mounted = true;
    void (async () => {
      let snapshot = await getActiveSessionSnapshot();
      if (!snapshot || snapshot.planId !== plan.id) {
        const local = loadActiveSession();
        if (local && local.planId === plan.id) {
          snapshot = {
            version: 1,
            savedAtMs: local.savedAtMs,
            planId: local.planId,
            plan,
            state: local.state as SessionState,
          };
        }
      }
      if (!mounted) return;
      if (snapshot && snapshot.planId === plan.id && snapshot.state.status !== "idle" && snapshot.state.status !== "completed") {
        const enrichedSnapshotPlan = enrichPlanVisuals(snapshot.plan);
        const normalized = normalizeSessionStateAfterRestore(
          { ...snapshot.state, plan: enrichPlanVisuals(snapshot.state.plan ?? enrichedSnapshotPlan) },
          Date.now(),
        );
        dispatch({ type: "RESTORE_SESSION", state: normalized });
      }
      setRestored(true);
    })();
    return () => {
      mounted = false;
    };
  }, [libraryMode, plan, restored]);

  useEffect(() => {
    if (libraryMode || !plan || !restored) return;
    if (state.status !== "idle") return;
    dispatch({ type: "START_SESSION", plan, nowMs: Date.now() });
  }, [libraryMode, plan, restored, state.status]);

  useSessionTimer(state, dispatch);
  useWakeLock(Boolean(libraryMode ? libraryPlan : plan) && state.status !== "idle" && state.status !== "completed");

  // If we restored and phase time already elapsed while away, advance deterministically via TICK.
  useEffect(() => {
    if (!restored) return;
    if (state.status === "work_active" || state.status === "rest_active") {
      dispatch({ type: "TICK", nowMs: Date.now() });
    }
  }, [restored, state.status]);

  useEffect(() => {
    if (state.status !== "work_active" && state.status !== "rest_active") return;
    const id = window.setInterval(() => setTickNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [state.status]);

  // Persist active session snapshot on key transitions/changes.
  useEffect(() => {
    if (libraryMode || !plan) return;
    if (state.status === "idle") return;
    if (state.status === "completed") {
      void clearActiveSessionSnapshot();
      clearActiveSession();
      return;
    }
    void saveActiveSessionSnapshot({
      version: 1,
      savedAtMs: Date.now(),
      planId: plan.id,
      plan,
      state,
    });
    saveActiveSession({ planId: plan.id, savedAtMs: Date.now(), state });
  }, [libraryMode, plan, state]);

  // Best-effort save on tab hide / unload.
  useEffect(() => {
    if (libraryMode || !plan) return;
    const save = () => {
      if (state.status === "idle" || state.status === "completed") return;
      void saveActiveSessionSnapshot({ version: 1, savedAtMs: Date.now(), planId: plan.id, plan, state });
      saveActiveSession({ planId: plan.id, savedAtMs: Date.now(), state });
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") save(); };
    window.addEventListener("beforeunload", save);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", save);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [libraryMode, plan, state]);

  useEffect(() => {
    if (libraryMode || state.status !== "completed" || !plan) return;
    void clearActiveSessionSnapshot();
    navigate(`/workout/${plan.id}/complete`, { replace: true, state: { planId: plan.id, sessionState: state } });
  }, [libraryMode, state.status, state, plan, navigate]);

  const activePlan = libraryMode ? (libraryPlan ?? plan) : plan;
  const currentExercise = libraryMode
    ? (activePlan?.exercises[state.currentExerciseIndex] ?? null)
    : getCurrentExercise(state);
  const progress = getProgressPercent(state);
  const completedCount = getCompletedCount(state);
  const phaseRemainingSeconds = getPhaseRemainingSeconds(state, tickNow);
  const elapsedSeconds = getElapsedSeconds(state, tickNow);

  const phaseTotalSeconds = useMemo(() => Math.max(1, Math.round(state.phaseDurationMs / 1000)), [state.phaseDurationMs]);
  const phaseProgress = state.phaseDurationMs > 0 ? phaseRemainingSeconds / phaseTotalSeconds : 1;
  const isPaused = state.status === "paused";
  const isRest = state.status === "rest_active" || (state.status === "paused" && state.pausedFrom === "rest_active");
  const isWork = state.status === "work_active" || (state.status === "paused" && state.pausedFrom === "work_active");

  async function toggleLibraryMode() {
    setLibraryError(null);
    if (libraryMode) {
      setLibraryMode(false);
      setCustomIds(null);
      setCustomTitle(null);
      if (plan) dispatch({ type: "START_SESSION", plan, nowMs: Date.now() });
      return;
    }
    if (!library) {
      setLibraryLoading(true);
      try {
        setLibrary(await loadMasterExerciseLibrary());
      } catch (e) {
        setLibraryError(e instanceof Error ? e.message : "Could not load workout library.");
        return;
      } finally {
        setLibraryLoading(false);
      }
    }
    setLibraryMode(true);
  }

  function handleMarkDone() {
    if (libraryMode && library && currentExercise?.exerciseId) {
      const ex = library.exercises.find((e) => e.id === currentExercise.exerciseId);
      if (ex) saveLibraryProgress(recordCompletedExercise(loadLibraryProgress(), ex));
    }
    dispatch({ type: "MARK_DONE", nowMs: Date.now() });
  }

  if (loading) {
    return <main className="page-wrap"><PageHeader eyebrow="Workout Session" title="Loading session..." subtitle="Preparing your guided workout." /></main>;
  }

  if (!activePlan || !currentExercise) {
    return (
      <main className="page-wrap">
        <PageHeader eyebrow="Workout Session" title="Plan not found" subtitle="Build a plan first, then start a session." />
        <Button onClick={() => navigate("/onboarding")}>Build My Plan</Button>
      </main>
    );
  }

  const totalExercises = activePlan.exercises.length;
  const currentNumber = state.currentExerciseIndex + 1;
  const nextExercise = activePlan.exercises[state.currentExerciseIndex + 1] ?? null;
  const canGoPrev = state.currentExerciseIndex > 0;
  const timerLabel = state.phaseEndsAtMs ? formatSeconds(phaseRemainingSeconds) : "Done when ready";
  const timerSublabel = isRest ? "Rest" : currentExercise.workType === "timed" ? "Work" : "Reps";
  const artExercise = isRest && nextExercise ? nextExercise : currentExercise;
  const artMediaInput = {
    exerciseId: artExercise.exerciseId,
    name: artExercise.name,
    bodyArea: artExercise.bodyArea,
    cues: artExercise.cues,
    goal: activePlan.goal,
    martialArtsStyle: activePlan.martialArtsStyle,
    basketballStyle: activePlan.basketballStyle,
  };
  const artMedia = resolveExerciseMedia(artMediaInput);
  const currentMedia = resolveExerciseMedia({
    exerciseId: currentExercise.exerciseId,
    name: currentExercise.name,
    bodyArea: currentExercise.bodyArea,
    cues: currentExercise.cues,
    goal: activePlan.goal,
    martialArtsStyle: activePlan.martialArtsStyle,
    basketballStyle: activePlan.basketballStyle,
  });
  const artFocusCue = libraryMode ? (artExercise.cues[0] ?? "") : artMedia.focusCue;
  const currentFocusCue = libraryMode ? (currentExercise.cues[0] ?? "") : currentMedia.focusCue;

  return (
    <main className="page-wrap pb-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to={libraryMode ? "/personalized" : `/workout/${plan?.id ?? ""}`} className="btn-secondary min-h-[48px] px-4 py-2 text-sm">Back</Link>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">
            {libraryMode ? activePlan.title : plan ? goalDisplayLabel(plan.goal, plan.martialArtsStyle, plan.basketballStyle) : "Workout Session"}
          </p>
          <p className="text-xs text-ink-muted">{libraryMode ? "Vector GIF database" : plan?.title ?? "Personalized library"}</p>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleLibraryMode()}
            aria-pressed={libraryMode}
            className="btn-secondary min-h-[44px] px-3 py-2 text-sm"
            data-testid="library-mode-toggle"
          >
            {libraryLoading ? "Loading library..." : libraryMode ? "Use My Workout Plan" : "Use Workout Library"}
          </button>
          {libraryMode && library ? (
            <>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <label className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <span>Category</span>
                  <select
                    aria-label="Category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="min-h-[40px] min-w-0 flex-1 rounded-md border border-border bg-white px-2 text-xs text-ink"
                  >
                    <option value="ALL">All categories</option>
                    {library.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-2 w-full">
                <LevelFilter value={level} onChange={setLevel} />
              </div>
            </>
          ) : null}
        </div>
        {libraryError ? <p className="mt-2 text-xs text-coral-dark" role="alert">{libraryError}</p> : null}
        {libraryMode && library ? (
          <p className="mt-2 text-xs text-ink-muted" data-testid="library-count">
            {filteredLibraryExercises.length} exercises from ./master_exercises.json
          </p>
        ) : null}
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-headline text-sm font-600 text-coral-dark">
              {isRest ? "Rest break" : `Exercise ${currentNumber} of ${totalExercises}`}
            </p>
            <h1 className="mt-1 font-headline text-[26px] font-800 leading-8 tracking-[-0.4px] text-ink">
              {isRest ? "Take a breather" : currentExercise.name}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {isRest
                ? nextExercise ? `Next: ${nextExercise.name}` : "Final exercise complete"
                : `${currentExercise.bodyArea} • ${currentExercise.workType === "timed" ? `${currentExercise.workSeconds}s` : `${currentExercise.reps} reps`}`}
            </p>
          </div>
          <span className="chip" aria-label={`Elapsed time ${formatSeconds(elapsedSeconds)}`}>{formatSeconds(elapsedSeconds)} elapsed</span>
        </div>

        <div className="mt-4">
          <ProgressBar value={progress} label={`${completedCount}/${totalExercises} exercises completed`} tone="teal" />
        </div>
      </Card>

      {libraryMode && state.status === "completed" ? (
        <Card className="mt-4 p-4">
          <p className="font-headline text-lg font-700 text-ink">Library workout complete!</p>
          <p className="mt-1 text-sm text-ink-muted">{completedCount}/{totalExercises} exercises completed.</p>
          <Button className="mt-3" onClick={() => {
            if (libraryPlan) dispatch({ type: "START_SESSION", plan: libraryPlan, nowMs: Date.now() });
          }}>Restart workout</Button>
        </Card>
      ) : null}

      <div className="mt-4 grid gap-5">
        <Card className="p-4">
          <p className={`mb-2 text-xs font-semibold uppercase tracking-[0.08em] ${isRest ? "text-teal-dark" : "text-coral-dark"}`}>
            {isRest
              ? nextExercise
                ? `Next up preview • ${nextExercise.name}`
                : "Final stretch"
              : `Movement demo • Exercise ${currentNumber}`}
          </p>

          {libraryMode ? (
            <img
              src={artExercise.visual.src}
              alt={artExercise.name}
              className="mx-auto block aspect-square w-full rounded-lg border border-border bg-[#FFF7F5] object-contain"
              data-testid="active-workout-gif"
            />
          ) : (
            <ExerciseAnimation
              exercise={artMediaInput}
              playing={!isPaused}
              className="mx-auto w-full"
            />
          )}

          <div className="mt-4 flex items-center gap-4">
            <div className="shrink-0">
              <TimerRing
                size={112}
                strokeWidth={9}
                progress={isRest ? 1 - phaseProgress : phaseProgress}
                label={state.phaseEndsAtMs ? timerLabel : (currentExercise.workType === "reps" && isWork ? `${currentExercise.reps}` : timerLabel)}
                sublabel={state.phaseEndsAtMs ? timerSublabel : (isWork ? "Reps target" : timerSublabel)}
                tone={isRest ? "teal" : "coral"}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink" aria-live="polite">
                {isPaused
                  ? "Paused. Resume when you're ready."
                  : isRest
                    ? "Breathe slowly and mirror the next move preview."
                    : currentExercise.workType === "timed"
                      ? "Follow the demo and keep a steady pace."
                      : "Complete the reps at a comfortable pace, then mark done."}
              </p>
              <p className="mt-2 rounded-md bg-teal-soft px-2.5 py-2 text-xs font-medium leading-4 text-teal-dark">
                {artFocusCue}
              </p>
            </div>
          </div>

          {libraryMode && !isRest ? (
            <label className="mt-3 flex items-center gap-2 text-sm font-medium text-ink">
              <input
                type="checkbox"
                data-testid="mark-done-checkbox"
                checked={state.exerciseStatuses[state.currentExerciseIndex] === "completed"}
                onChange={() => handleMarkDone()}
                className="h-5 w-5 accent-coral"
              />
              Mark Exercise Done
            </label>
          ) : null}

          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            {isPaused ? (
              <Button onClick={() => dispatch({ type: "RESUME", nowMs: Date.now() })} aria-label="Resume workout">Resume</Button>
            ) : (
              <Button variant="secondary" onClick={() => dispatch({ type: "PAUSE", nowMs: Date.now() })} aria-label="Pause workout">Pause</Button>
            )}

            {isRest ? (
              <Button onClick={() => dispatch({ type: "SKIP_REST", nowMs: Date.now() })} aria-label="Skip rest">Skip Rest</Button>
            ) : (
              <Button onClick={handleMarkDone} aria-label="Mark exercise done">Mark Done</Button>
            )}
          </div>

          {isRest ? (
            <button className="btn-secondary mt-3 w-full" onClick={() => dispatch({ type: "ADD_REST_TIME", ms: 15000, nowMs: Date.now() })} aria-label="Add 15 seconds to rest">
              +15s Rest
            </button>
          ) : null}

          {libraryMode && library && filteredLibraryExercises.length > 0 ? (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">Filtered exercises</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {filteredLibraryExercises.map((ex, index) => (
                  <div
                    key={ex.id}
                    className={`w-24 shrink-0 rounded-md border p-1 ${index === state.currentExerciseIndex ? "border-coral bg-[#FFF7F5]" : "border-border bg-white"}`}
                  >
                    <img
                      src={resolveGifUrl(ex.gif_path, library.sourceUrl)}
                      alt={ex.name}
                      loading="lazy"
                      decoding="async"
                      className="aspect-square w-full rounded object-contain"
                      data-testid="library-exercise-gif"
                    />
                    <p className="mt-1 truncate text-[11px] font-medium text-ink" title={ex.name}>
                      {index + 1}. {ex.name}
                    </p>
                    <p className="text-[10px] text-ink-muted">{ex.level}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Card>

        {!isRest ? (
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-headline text-base font-700 text-ink">Form cues</p>
              <span className="chip">{currentExercise.workType === "timed" ? `Work ${currentExercise.workSeconds}s` : `${currentExercise.reps} reps`}</span>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-md border border-border bg-[#FFF7F5] p-2">
              {libraryMode ? (
                <img
                  src={currentExercise.visual.src}
                  alt={`${currentExercise.name} animated demonstration`}
                  className="h-24 w-24 shrink-0 rounded bg-[#FFF7F5] object-contain"
                  data-testid="library-form-gif"
                />
              ) : (
                <ExerciseGifThumbnail
                  exercise={{
                    exerciseId: currentExercise.exerciseId,
                    name: currentExercise.name,
                    bodyArea: currentExercise.bodyArea,
                    cues: currentExercise.cues,
                  }}
                  eager
                  className="h-24 w-32 shrink-0 rounded bg-[#FFF7F5] object-contain"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-coral-dark">Looping GIF reference</p>
                <p className="mt-1 text-xs leading-5 text-ink">{currentFocusCue}</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {currentExercise.cues.map((cue) => (
                <li key={cue} className="flex gap-2 text-sm text-ink">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
            {currentExercise.commonMistake ? (
              <div className="mt-4 rounded-md bg-amber-50 px-3 py-3 text-sm text-amber-900">
                <p className="font-semibold">Common mistake</p>
                <p className="mt-1">{currentExercise.commonMistake}</p>
              </div>
            ) : null}
            {currentExercise.modifications[0] ? (
              <div className="mt-3 rounded-md bg-teal-soft px-3 py-3 text-sm text-teal-dark">
                <p className="font-semibold">Make it easier</p>
                <p className="mt-1">{currentExercise.modifications[0]}</p>
              </div>
            ) : null}
          </Card>
        ) : (
          <Card className="p-4">
            <p className="font-headline text-base font-700 text-ink">Up next</p>
            {nextExercise ? (
              <div className="mt-3">
                <p className="font-headline text-lg font-700 text-ink">{nextExercise.name}</p>
                <ul className="mt-2 space-y-1.5">
                  {nextExercise.cues.slice(0, 2).map((cue) => (
                    <li key={cue} className="text-sm text-ink-muted">• {cue}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">You&apos;re about to finish this session.</p>
            )}
          </Card>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn-secondary w-full" disabled={!canGoPrev} onClick={() => dispatch({ type: "PREV_EXERCISE", nowMs: Date.now() })} aria-label="Go to previous exercise">
          Previous
        </button>
        <button className="btn-secondary w-full" onClick={() => dispatch({ type: "NEXT_EXERCISE", nowMs: Date.now() })} aria-label={isRest ? "Start next exercise" : "Skip to next exercise"}>
          {isRest ? "Start Next" : "Skip / Next"}
        </button>
      </div>

      <div className="mt-4 flex items-center justify-center">
        <button
          className="min-h-[44px] px-2 text-sm font-medium text-ink-muted underline underline-offset-4"
          onClick={() => {
            void clearActiveSessionSnapshot();
            navigate(libraryMode ? "/personalized" : `/workout/${plan?.id ?? ""}`);
          }}
          aria-label="End session and return to workout preview"
        >
          End session
        </button>
      </div>
    </main>
  );
}

