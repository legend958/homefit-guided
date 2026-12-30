import type { SessionState } from "./sessionTypes";

export function getCurrentExercise(state: SessionState) {
  if (!state.plan) return null;
  return state.plan.exercises[state.currentExerciseIndex] ?? null;
}

export function getCompletedCount(state: SessionState) {
  return state.exerciseStatuses.filter((s) => s === "completed").length;
}

export function getProgressPercent(state: SessionState) {
  if (!state.plan || state.plan.exercises.length === 0) return 0;
  return (getCompletedCount(state) / state.plan.exercises.length) * 100;
}

export function getPhaseRemainingSeconds(state: SessionState, nowMs = Date.now()) {
  if (state.status === "work_active" || state.status === "rest_active") {
    if (state.phaseEndsAtMs) return Math.max(0, Math.ceil((state.phaseEndsAtMs - nowMs) / 1000));
    // manual reps phase
    return Math.max(0, Math.ceil(state.phaseRemainingMs / 1000));
  }
  return Math.max(0, Math.ceil(state.phaseRemainingMs / 1000));
}

export function getElapsedSeconds(state: SessionState, nowMs = Date.now()) {
  const running = state.runningSinceMs != null ? Math.max(0, nowMs - state.runningSinceMs) : 0;
  return Math.floor((state.elapsedOffsetMs + running) / 1000);
}

export function formatSeconds(totalSeconds: number) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
