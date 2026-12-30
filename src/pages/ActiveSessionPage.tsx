import { useEffect, useMemo, useReducer, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

export function ActiveSessionPage() {
  const { planId = "" } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [state, dispatch] = useReducer(sessionReducer, initialSessionState);
  const [tickNow, setTickNow] = useState(Date.now());
  const [restored, setRestored] = useState(false);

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
    if (!plan || restored) return;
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
  }, [plan, restored]);

  useEffect(() => {
    if (!plan || !restored) return;
    if (state.status !== "idle") return;
    dispatch({ type: "START_SESSION", plan, nowMs: Date.now() });
  }, [plan, restored, state.status]);

  useSessionTimer(state, dispatch);
  useWakeLock(Boolean(plan) && state.status !== "idle" && state.status !== "completed");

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
    if (!plan) return;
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
  }, [plan, state]);

  // Best-effort save on tab hide / unload.
  useEffect(() => {
    if (!plan) return;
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
  }, [plan, state]);

  useEffect(() => {
    if (state.status === "completed" && plan) {
      void clearActiveSessionSnapshot();
      navigate(`/workout/${plan.id}/complete`, { replace: true, state: { planId: plan.id, sessionState: state } });
    }
  }, [state.status, state, plan, navigate]);

  const currentExercise = getCurrentExercise(state);
  const progress = getProgressPercent(state);
  const completedCount = getCompletedCount(state);
  const phaseRemainingSeconds = getPhaseRemainingSeconds(state, tickNow);
  const elapsedSeconds = getElapsedSeconds(state, tickNow);

  const phaseTotalSeconds = useMemo(() => Math.max(1, Math.round(state.phaseDurationMs / 1000)), [state.phaseDurationMs]);
  const phaseProgress = state.phaseDurationMs > 0 ? phaseRemainingSeconds / phaseTotalSeconds : 1;
  const isPaused = state.status === "paused";
  const isRest = state.status === "rest_active" || (state.status === "paused" && state.pausedFrom === "rest_active");
  const isWork = state.status === "work_active" || (state.status === "paused" && state.pausedFrom === "work_active");

  if (loading) {
    return <main className="page-wrap"><PageHeader eyebrow="Workout Session" title="Loading session..." subtitle="Preparing your guided workout." /></main>;
  }

  if (!plan || !currentExercise) {
    return (
      <main className="page-wrap">
        <PageHeader eyebrow="Workout Session" title="Plan not found" subtitle="Build a plan first, then start a session." />
        <Button onClick={() => navigate("/onboarding")}>Build My Plan</Button>
      </main>
    );
  }

  const totalExercises = plan.exercises.length;
  const currentNumber = state.currentExerciseIndex + 1;
  const nextExercise = plan.exercises[state.currentExerciseIndex + 1] ?? null;
  const canGoPrev = state.currentExerciseIndex > 0;
  const timerLabel = state.phaseEndsAtMs ? formatSeconds(phaseRemainingSeconds) : "Done when ready";
  const timerSublabel = isRest ? "Rest" : currentExercise.workType === "timed" ? "Work" : "Reps";
  const artExercise = isRest && nextExercise ? nextExercise : currentExercise;
  const artMediaInput = {
    exerciseId: artExercise.exerciseId,
    name: artExercise.name,
    bodyArea: artExercise.bodyArea,
    cues: artExercise.cues,
    goal: plan.goal,
    martialArtsStyle: plan.martialArtsStyle,
    basketballStyle: plan.basketballStyle,
  };
  const artMedia = resolveExerciseMedia(artMediaInput);
  const currentMedia = resolveExerciseMedia({
    exerciseId: currentExercise.exerciseId,
    name: currentExercise.name,
    bodyArea: currentExercise.bodyArea,
    cues: currentExercise.cues,
    goal: plan.goal,
    martialArtsStyle: plan.martialArtsStyle,
    basketballStyle: plan.basketballStyle,
  });

  return (
    <main className="page-wrap pb-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to={`/workout/${plan.id}`} className="btn-secondary min-h-[48px] px-4 py-2 text-sm">Back</Link>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">{goalDisplayLabel(plan.goal, plan.martialArtsStyle, plan.basketballStyle)}</p>
          <p className="text-xs text-ink-muted">{plan.title}</p>
        </div>
      </div>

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

      <div className="mt-4 grid gap-5">
        <Card className="p-4">
          <p className={`mb-2 text-xs font-semibold uppercase tracking-[0.08em] ${isRest ? "text-teal-dark" : "text-coral-dark"}`}>
            {isRest
              ? nextExercise
                ? `Next up preview • ${nextExercise.name}`
                : "Final stretch"
              : `Movement demo • Exercise ${currentNumber}`}
          </p>

          <ExerciseAnimation
            exercise={artMediaInput}
            playing={!isPaused}
            className="mx-auto w-full"
          />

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
                {artMedia.focusCue}
              </p>
            </div>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            {isPaused ? (
              <Button onClick={() => dispatch({ type: "RESUME", nowMs: Date.now() })} aria-label="Resume workout">Resume</Button>
            ) : (
              <Button variant="secondary" onClick={() => dispatch({ type: "PAUSE", nowMs: Date.now() })} aria-label="Pause workout">Pause</Button>
            )}

            {isRest ? (
              <Button onClick={() => dispatch({ type: "SKIP_REST", nowMs: Date.now() })} aria-label="Skip rest">Skip Rest</Button>
            ) : (
              <Button onClick={() => dispatch({ type: "MARK_DONE", nowMs: Date.now() })} aria-label="Mark exercise done">Mark Done</Button>
            )}
          </div>

          {isRest ? (
            <button className="btn-secondary mt-3 w-full" onClick={() => dispatch({ type: "ADD_REST_TIME", ms: 15000, nowMs: Date.now() })} aria-label="Add 15 seconds to rest">
              +15s Rest
            </button>
          ) : null}
        </Card>

        {!isRest ? (
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-headline text-base font-700 text-ink">Form cues</p>
              <span className="chip">{currentExercise.workType === "timed" ? `Work ${currentExercise.workSeconds}s` : `${currentExercise.reps} reps`}</span>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-md border border-border bg-[#FFF7F5] p-2">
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
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-coral-dark">Looping GIF reference</p>
                <p className="mt-1 text-xs leading-5 text-ink">{currentMedia.focusCue}</p>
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
            <div className="mt-4 rounded-md bg-amber-50 px-3 py-3 text-sm text-amber-900">
              <p className="font-semibold">Common mistake</p>
              <p className="mt-1">{currentExercise.commonMistake}</p>
            </div>
            <div className="mt-3 rounded-md bg-teal-soft px-3 py-3 text-sm text-teal-dark">
              <p className="font-semibold">Make it easier</p>
              <p className="mt-1">{currentExercise.modifications[0]}</p>
            </div>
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
            navigate(`/workout/${plan.id}`);
          }}
          aria-label="End session and return to workout preview"
        >
          End session
        </button>
      </div>
    </main>
  );
}

