import type { Goal, DurationMinutes, WorkoutPlan, MartialArtsStyle, BasketballStyle } from "@/domain/types";
import { enrichPlanVisuals } from "@/content/exerciseMedia";
import { browserStorage, type StorageAdapter } from "./storageAdapter";

export interface CachedPlanEntry {
  cacheKey: string;
  plan: WorkoutPlan;
  createdAt: string;
}

interface PlanCacheState {
  entries: Record<string, CachedPlanEntry>; // by cacheKey (latest for key)
  byId: Record<string, string>; // planId -> cacheKey
}

export interface PlanRequestRef {
  goal: Goal;
  durationMinutes: DurationMinutes;
  martialArtsStyle?: MartialArtsStyle;
  basketballStyle?: BasketballStyle;
}

interface TodayPlanState {
  byDate: Record<string, { cacheKey: string; planId: string } & PlanRequestRef>;
}

const PLAN_CACHE_KEY = "hfg:generatedPlanCache";
const TODAY_PLAN_KEY = "hfg:todayPlan";

export function buildPlanCacheKey(input: PlanRequestRef & {
  noEquipment: boolean;
  smallSpace: boolean;
  schemaVersion: string;
}): string {
  const styleSegment =
    input.goal === "martial_arts_basics"
      ? input.martialArtsStyle ?? "boxing"
      : input.goal === "basketball_workout"
        ? input.basketballStyle ?? "basketball_fundamentals"
        : "none";
  return [
    `goal:${input.goal}`,
    `duration:${input.durationMinutes}`,
    `equipment:${input.noEquipment ? "none" : "any"}`,
    `space:${input.smallSpace ? "small" : "any"}`,
    "level:beginner",
    `style:${styleSegment}`,
    `v:${input.schemaVersion}`,
  ].join("|");
}

async function getCacheState(storage: StorageAdapter): Promise<PlanCacheState> {
  return (await storage.get<PlanCacheState>(PLAN_CACHE_KEY)) ?? { entries: {}, byId: {} };
}

export async function getCachedPlan(cacheKey: string, storage: StorageAdapter = browserStorage): Promise<CachedPlanEntry | null> {
  const state = await getCacheState(storage);
  const entry = state.entries?.[cacheKey] ?? null;
  if (!entry) return null;
  return { ...entry, plan: enrichPlanVisuals(entry.plan) };
}

export async function getCachedPlanById(planId: string, storage: StorageAdapter = browserStorage): Promise<WorkoutPlan | null> {
  const state = await getCacheState(storage);
  const key = state.byId?.[planId];
  if (!key) return null;
  const plan = state.entries?.[key]?.plan ?? null;
  return plan ? enrichPlanVisuals(plan) : null;
}

export async function saveCachedPlan(cacheKey: string, plan: WorkoutPlan, storage: StorageAdapter = browserStorage): Promise<void> {
  const state = await getCacheState(storage);
  state.entries[cacheKey] = { cacheKey, plan: enrichPlanVisuals(plan), createdAt: new Date().toISOString() };
  state.byId[plan.id] = cacheKey;
  await storage.set(PLAN_CACHE_KEY, state);
}

export async function getTodayPlanRef(dateKey: string, storage: StorageAdapter = browserStorage) {
  const state = await storage.get<TodayPlanState>(TODAY_PLAN_KEY);
  return state?.byDate?.[dateKey] ?? null;
}

export async function saveTodayPlanRef(
  dateKey: string,
  ref: { cacheKey: string; planId: string } & PlanRequestRef,
  storage: StorageAdapter = browserStorage,
): Promise<void> {
  const state = (await storage.get<TodayPlanState>(TODAY_PLAN_KEY)) ?? { byDate: {} };
  state.byDate[dateKey] = ref;
  await storage.set(TODAY_PLAN_KEY, state);
}

export async function getTodayPlan(dateKey: string, storage: StorageAdapter = browserStorage): Promise<WorkoutPlan | null> {
  const ref = await getTodayPlanRef(dateKey, storage);
  if (!ref) return null;
  const cached = await getCachedPlan(ref.cacheKey, storage);
  if (!cached) return null;
  return cached.plan;
}
