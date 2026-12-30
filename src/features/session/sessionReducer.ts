import type { SessionAction, SessionState } from "./sessionTypes";
import { initialSessionState } from "./sessionTypes";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function getWorkDurationMs(plan: SessionState["plan"], index: number): number | null {
  const ex = plan?.exercises[index];
  if (!ex) return null;
  if (ex.workType === "timed") return Math.max(1, (ex.workSeconds ?? 30)) * 1000;
  return null; // reps = manual
}

function getRestDurationMs(plan: SessionState["plan"], index: number): number {
  const ex = plan?.exercises[index];
  return Math.max(0, (ex?.restSeconds ?? plan?.restBetweenExercisesSec ?? 20)) * 1000;
}

function makeExerciseStatuses(count: number) {
  return Array.from({ length: count }, () => "pending" as const);
}

function startWorkPhase(state: SessionState, exerciseIndex: number, nowMs: number): SessionState {
  const plan = state.plan!;
  const durationMs = getWorkDurationMs(plan, exerciseIndex);
  return {
    ...state,
    status: "work_active",
    currentExerciseIndex: exerciseIndex,
    phase: "work",
    pausedFrom: null,
    phaseDurationMs: durationMs ?? 0,
    phaseEndsAtMs: durationMs ? nowMs + durationMs : null,
    phaseRemainingMs: durationMs ?? 0,
    completedAtMs: null,
  };
}

function startRestPhase(state: SessionState, nowMs: number): SessionState {
  const durationMs = getRestDurationMs(state.plan, state.currentExerciseIndex);
  if (durationMs <= 0) {
    // No rest: advance immediately.
    return advanceAfterRest({ ...state, phase: "rest" }, nowMs);
  }
  return {
    ...state,
    status: "rest_active",
    phase: "rest",
    pausedFrom: null,
    phaseDurationMs: durationMs,
    phaseEndsAtMs: nowMs + durationMs,
    phaseRemainingMs: durationMs,
  };
}

function finishSession(state: SessionState, nowMs: number): SessionState {
  const elapsedOffsetMs =
    state.runningSinceMs != null ? state.elapsedOffsetMs + Math.max(0, nowMs - state.runningSinceMs) : state.elapsedOffsetMs;
  return {
    ...state,
    status: "completed",
    pausedFrom: null,
    phaseEndsAtMs: null,
    phaseRemainingMs: 0,
    runningSinceMs: null,
    elapsedOffsetMs,
    completedAtMs: nowMs,
  };
}

function advanceAfterRest(state: SessionState, nowMs: number): SessionState {
  const plan = state.plan!;
  const nextIndex = state.currentExerciseIndex + 1;
  if (nextIndex >= plan.exercises.length) {
    return finishSession(state, nowMs);
  }
  return startWorkPhase(state, nextIndex, nowMs);
}

function completeCurrentExercise(state: SessionState): SessionState {
  const statuses = [...state.exerciseStatuses];
  if (statuses[state.currentExerciseIndex] === "pending") {
    statuses[state.currentExerciseIndex] = "completed";
  }
  return { ...state, exerciseStatuses: statuses };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "START_SESSION": {
      const count = action.plan.exercises.length;
      const base: SessionState = {
        ...initialSessionState,
        status: "ready",
        plan: action.plan,
        currentExerciseIndex: 0,
        phase: "work",
        phaseDurationMs: 0,
        phaseEndsAtMs: null,
        phaseRemainingMs: 0,
        exerciseStatuses: makeExerciseStatuses(count),
        startedAtMs: action.nowMs,
        elapsedOffsetMs: 0,
        runningSinceMs: action.nowMs,
        completedAtMs: null,
      };
      return startWorkPhase(base, 0, action.nowMs);
    }

    case "TICK": {
      if (state.status !== "work_active" && state.status !== "rest_active") return state;
      if (!state.phaseEndsAtMs) return state; // manual phase (reps)
      const remaining = state.phaseEndsAtMs - action.nowMs;
      if (remaining > 0) {
        if (remaining === state.phaseRemainingMs) return state;
        return { ...state, phaseRemainingMs: remaining };
      }
      // Phase ended.
      if (state.status === "work_active") {
        const withComplete = completeCurrentExercise({ ...state, phaseRemainingMs: 0 });
        return startRestPhase(withComplete, action.nowMs);
      }
      // rest ended
      return advanceAfterRest({ ...state, phaseRemainingMs: 0 }, action.nowMs);
    }

    case "PAUSE": {
      if (state.status !== "work_active" && state.status !== "rest_active") return state;
      const remaining = state.phaseEndsAtMs ? Math.max(0, state.phaseEndsAtMs - action.nowMs) : state.phaseRemainingMs;
      const elapsedOffsetMs =
        state.runningSinceMs != null ? state.elapsedOffsetMs + Math.max(0, action.nowMs - state.runningSinceMs) : state.elapsedOffsetMs;
      return {
        ...state,
        status: "paused",
        pausedFrom: state.status,
        phaseEndsAtMs: null,
        phaseRemainingMs: remaining,
        elapsedOffsetMs,
        runningSinceMs: null,
      };
    }

    case "RESUME": {
      if (state.status !== "paused" || !state.pausedFrom) return state;
      const phaseEndsAtMs = state.phaseDurationMs > 0 ? action.nowMs + state.phaseRemainingMs : null;
      return {
        ...state,
        status: state.pausedFrom,
        pausedFrom: null,
        phaseEndsAtMs,
        runningSinceMs: action.nowMs,
      };
    }

    case "MARK_DONE": {
      if (state.status !== "work_active" && state.status !== "paused") return state;
      if (state.status === "paused" && state.pausedFrom !== "work_active") return state;
      // If paused during work, treat as completing work now and move to rest (unpauses timer flow).
      const base = state.status === "paused"
        ? { ...state, status: "work_active" as const, pausedFrom: null, runningSinceMs: state.runningSinceMs ?? action.nowMs }
        : state;
      const withComplete = completeCurrentExercise({ ...base, phaseRemainingMs: 0, phaseEndsAtMs: null });
      return startRestPhase(withComplete, action.nowMs);
    }

    case "NEXT_EXERCISE": {
      if (!state.plan) return state;
      if (state.status === "completed" || state.status === "idle") return state;
      const now = action.nowMs;
      if (state.status === "rest_active" || (state.status === "paused" && state.pausedFrom === "rest_active")) {
        const runningSinceMs = state.runningSinceMs ?? now;
        return advanceAfterRest({ ...state, status: "rest_active", pausedFrom: null, runningSinceMs }, now);
      }
      // From work: mark current done then go to rest/next.
      const wasPaused = state.status === "paused";
      const base = wasPaused ? { ...state, status: "work_active" as const, pausedFrom: null, runningSinceMs: state.runningSinceMs ?? now } : state;
      const withComplete = completeCurrentExercise({ ...base, phaseRemainingMs: 0, phaseEndsAtMs: null });
      return startRestPhase(withComplete, now);
    }

    case "PREV_EXERCISE": {
      if (!state.plan) return state;
      if (state.status === "idle" || state.status === "completed") return state;
      const prevIndex = clamp(state.currentExerciseIndex - 1, 0, state.plan.exercises.length - 1);
      const wasPaused = state.status === "paused";
      const base = wasPaused
        ? { ...state, status: "work_active" as const, pausedFrom: null, runningSinceMs: state.runningSinceMs ?? action.nowMs }
        : state;
      // Keep completion statuses; just navigate.
      return startWorkPhase({ ...base, status: "ready" }, prevIndex, action.nowMs);
    }

    case "SKIP_REST": {
      if (state.status !== "rest_active" && !(state.status === "paused" && state.pausedFrom === "rest_active")) return state;
      const now = action.nowMs;
      const base = state.status === "paused"
        ? { ...state, status: "rest_active" as const, pausedFrom: null, runningSinceMs: state.runningSinceMs ?? now }
        : state;
      return advanceAfterRest({ ...base, phaseRemainingMs: 0, phaseEndsAtMs: null }, now);
    }

    case "ADD_REST_TIME": {
      if (state.status !== "rest_active" && !(state.status === "paused" && state.pausedFrom === "rest_active")) return state;
      const add = Math.max(0, action.ms);
      if (state.status === "paused") {
        return {
          ...state,
          phaseDurationMs: state.phaseDurationMs + add,
          phaseRemainingMs: state.phaseRemainingMs + add,
        };
      }
      const remaining = (state.phaseEndsAtMs ? Math.max(0, state.phaseEndsAtMs - action.nowMs) : state.phaseRemainingMs) + add;
      return {
        ...state,
        phaseDurationMs: state.phaseDurationMs + add,
        phaseRemainingMs: remaining,
        phaseEndsAtMs: action.nowMs + remaining,
      };
    }

    case "COMPLETE_SESSION": {
      if (!state.plan || state.status === "idle") return state;
      return finishSession(completeCurrentExercise(state), action.nowMs);
    }

    case "RESTORE_SESSION": {
      return action.state;
    }

    case "END_SESSION": {
      if (state.status === "idle") return state;
      const elapsedOffsetMs =
        state.runningSinceMs != null ? state.elapsedOffsetMs + Math.max(0, action.nowMs - state.runningSinceMs) : state.elapsedOffsetMs;
      return {
        ...state,
        status: "idle",
        pausedFrom: null,
        phaseEndsAtMs: null,
        phaseRemainingMs: 0,
        runningSinceMs: null,
        elapsedOffsetMs,
      };
    }

    default:
      return state;
  }
}
