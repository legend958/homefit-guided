import type { WorkoutPlan } from "@/domain/types";

export type SessionStatus = "idle" | "ready" | "work_active" | "rest_active" | "paused" | "completed";
export type SessionPhase = "work" | "rest";
export type ExerciseStatus = "pending" | "completed" | "skipped";

export interface SessionState {
  status: SessionStatus;
  plan: WorkoutPlan | null;
  currentExerciseIndex: number;
  phase: SessionPhase;
  pausedFrom: "work_active" | "rest_active" | null;
  phaseDurationMs: number;
  phaseEndsAtMs: number | null;
  phaseRemainingMs: number;
  exerciseStatuses: ExerciseStatus[];
  startedAtMs: number | null;
  elapsedOffsetMs: number;
  runningSinceMs: number | null;
  completedAtMs: number | null;
}

export type SessionAction =
  | { type: "START_SESSION"; plan: WorkoutPlan; nowMs: number }
  | { type: "TICK"; nowMs: number }
  | { type: "PAUSE"; nowMs: number }
  | { type: "RESUME"; nowMs: number }
  | { type: "MARK_DONE"; nowMs: number }
  | { type: "NEXT_EXERCISE"; nowMs: number }
  | { type: "PREV_EXERCISE"; nowMs: number }
  | { type: "SKIP_REST"; nowMs: number }
  | { type: "ADD_REST_TIME"; ms: number; nowMs: number }
  | { type: "COMPLETE_SESSION"; nowMs: number }
  | { type: "RESTORE_SESSION"; state: SessionState }
  | { type: "END_SESSION"; nowMs: number };

export const initialSessionState: SessionState = {
  status: "idle",
  plan: null,
  currentExerciseIndex: 0,
  phase: "work",
  pausedFrom: null,
  phaseDurationMs: 0,
  phaseEndsAtMs: null,
  phaseRemainingMs: 0,
  exerciseStatuses: [],
  startedAtMs: null,
  elapsedOffsetMs: 0,
  runningSinceMs: null,
  completedAtMs: null,
};
