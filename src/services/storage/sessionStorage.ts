import type { EffortRating, SessionRecord, WorkoutPlan } from "@/domain/types";
import type { SessionState } from "@/features/session/sessionTypes";
import { browserStorage, type StorageAdapter } from "./storageAdapter";
import { getCompletedCount, getElapsedSeconds } from "@/features/session/sessionSelectors";
import { createId } from "@/utils/id";
import { enrichPlanVisuals } from "@/content/exerciseMedia";

export interface ActiveSessionSnapshot {
  version: 1;
  savedAtMs: number;
  planId: string;
  plan: WorkoutPlan;
  state: SessionState;
}

const ACTIVE_SESSION_KEY = "hfg:activeSessionSnapshot";
const COMPLETED_SESSIONS_KEY = "hfg:completedSessions";

export async function getActiveSessionSnapshot(storage: StorageAdapter = browserStorage): Promise<ActiveSessionSnapshot | null> {
  const snapshot = await storage.get<ActiveSessionSnapshot>(ACTIVE_SESSION_KEY);
  if (!snapshot || !snapshot.plan) return snapshot;
  return {
    ...snapshot,
    plan: enrichPlanVisuals(snapshot.plan),
    state: snapshot.state?.plan ? { ...snapshot.state, plan: enrichPlanVisuals(snapshot.state.plan) } : snapshot.state,
  };
}

export async function saveActiveSessionSnapshot(snapshot: ActiveSessionSnapshot, storage: StorageAdapter = browserStorage): Promise<void> {
  await storage.set(ACTIVE_SESSION_KEY, snapshot);
}

export async function clearActiveSessionSnapshot(storage: StorageAdapter = browserStorage): Promise<void> {
  await storage.remove(ACTIVE_SESSION_KEY);
}

export async function getCompletedSessions(storage: StorageAdapter = browserStorage): Promise<SessionRecord[]> {
  return (await storage.get<SessionRecord[]>(COMPLETED_SESSIONS_KEY)) ?? [];
}

export async function saveCompletedSession(record: SessionRecord, storage: StorageAdapter = browserStorage): Promise<void> {
  const existing = await getCompletedSessions(storage);
  const next = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, 50);
  await storage.set(COMPLETED_SESSIONS_KEY, next);
}

export function buildSessionRecordFromState(args: {
  state: SessionState;
  plan: WorkoutPlan;
  status: "completed" | "abandoned";
  effortRating?: EffortRating;
  nowMs?: number;
}): SessionRecord {
  const nowMs = args.nowMs ?? Date.now();
  const startedAtMs = args.state.startedAtMs ?? nowMs;
  const completedAtMs = args.state.completedAtMs ?? nowMs;
  return {
    id: createId("session"),
    planId: args.plan.id,
    goal: args.plan.goal,
    durationMinutes: args.plan.durationMinutes,
    startedAt: new Date(startedAtMs).toISOString(),
    completedAt: args.status === "completed" ? new Date(completedAtMs).toISOString() : undefined,
    status: args.status,
    effortRating: args.effortRating,
    exerciseProgress: args.plan.exercises.map((ex, index) => ({
      exerciseId: ex.exerciseId,
      status: args.state.exerciseStatuses[index] ?? "pending",
      elapsedSeconds: undefined,
    })),
  };
}

export function getSessionSummary(state: SessionState, plan: WorkoutPlan, nowMs = Date.now()) {
  return {
    completedCount: getCompletedCount(state),
    totalCount: plan.exercises.length,
    elapsedSeconds: getElapsedSeconds(state, nowMs),
  };
}
