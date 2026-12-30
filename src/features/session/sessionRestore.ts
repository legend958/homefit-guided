import type { SessionState } from "@/features/session/sessionTypes";

export function normalizeSessionStateAfterRestore(state: SessionState, nowMs: number): SessionState {
  if ((state.status === "work_active" || state.status === "rest_active") && state.phaseEndsAtMs) {
    if (state.phaseEndsAtMs > nowMs) {
      return { ...state, phaseRemainingMs: state.phaseEndsAtMs - nowMs };
    }
    // If time elapsed while away, clamp to 0 and let the next TICK advance.
    return { ...state, phaseRemainingMs: 0, phaseEndsAtMs: nowMs };
  }
  if (state.status === "paused") {
    return { ...state, runningSinceMs: null, phaseEndsAtMs: null };
  }
  if (state.status === "completed" || state.status === "idle") {
    return { ...state, runningSinceMs: null, phaseEndsAtMs: null };
  }
  return state;
}
