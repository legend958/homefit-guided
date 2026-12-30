import type { WorkoutPlan, MartialArtsStyle, BasketballStyle } from "@/domain/types";
import { PLAN_SCHEMA_VERSION } from "@/domain/types";
import { validateWorkoutPlan } from "@/domain/validation";
import { getFallbackPlan } from "@/content/index";
import { generateWorkoutPlanWithGroq } from "@/services/llm/groqClient";
import { browserStorage, type StorageAdapter } from "@/services/storage/storageAdapter";
import {
  buildPlanCacheKey,
  getCachedPlan,
  getCachedPlanById,
  getTodayPlan,
  saveCachedPlan,
  saveTodayPlanRef,
  type PlanRequestRef,
} from "@/services/storage/planCacheStorage";
import { formatDateKey } from "@/utils/date";
import { createId } from "@/utils/id";

export interface PlanRequest extends PlanRequestRef {
  noEquipment?: true;
  smallSpace?: true;
  dateKey?: string;
  forceNewVariation?: boolean;
}

export interface PlanResult {
  plan: WorkoutPlan;
  source: "cache" | "generated" | "fallback" | "today-cache";
  cacheKey: string;
  reused: boolean;
  notice?: string;
}

function makeVariation(plan: WorkoutPlan): WorkoutPlan {
  return {
    ...plan,
    id: createId("plan"),
    createdAt: new Date().toISOString(),
    title: plan.title.endsWith(" (Variation)") ? plan.title : `${plan.title} (Variation)`,
    source: plan.source ?? "fallback",
  };
}

function matchesRequest(plan: WorkoutPlan, request: PlanRequest) {
  if (plan.goal !== request.goal || plan.durationMinutes !== request.durationMinutes) return false;
  if (request.goal === "martial_arts_basics") {
    return (plan.martialArtsStyle ?? "boxing") === (request.martialArtsStyle ?? "boxing");
  }
  if (request.goal === "basketball_workout") {
    return (plan.basketballStyle ?? "basketball_fundamentals") === (request.basketballStyle ?? "basketball_fundamentals");
  }
  return true;
}

export async function getOrCreateTodayPlan(
  request: PlanRequest,
  storage: StorageAdapter = browserStorage,
): Promise<PlanResult> {
  const dateKey = request.dateKey ?? formatDateKey();
  const martialArtsStyle: MartialArtsStyle | undefined =
    request.goal === "martial_arts_basics" ? (request.martialArtsStyle ?? "boxing") : undefined;
  const basketballStyle: BasketballStyle | undefined =
    request.goal === "basketball_workout" ? (request.basketballStyle ?? "basketball_fundamentals") : undefined;
  const requestRef: PlanRequestRef = {
    goal: request.goal,
    durationMinutes: request.durationMinutes,
    martialArtsStyle,
    basketballStyle,
  };
  const cacheKey = buildPlanCacheKey({
    ...requestRef,
    noEquipment: request.noEquipment ?? true,
    smallSpace: request.smallSpace ?? true,
    schemaVersion: PLAN_SCHEMA_VERSION,
  });

  const existingToday = await getTodayPlan(dateKey, storage);
  if (existingToday && !request.forceNewVariation && matchesRequest(existingToday, { ...request, ...requestRef })) {
    const valid = validateWorkoutPlan(existingToday);
    if (valid.ok) {
      return { plan: existingToday, source: "today-cache", cacheKey, reused: true };
    }
  }

  const cached = await getCachedPlan(cacheKey, storage);
  if (cached && !request.forceNewVariation) {
    const valid = validateWorkoutPlan(cached.plan);
    if (valid.ok) {
      await saveTodayPlanRef(dateKey, { cacheKey, planId: cached.plan.id, ...requestRef }, storage);
      return { plan: cached.plan, source: "cache", cacheKey, reused: true };
    }
  }

  // Generate only when needed or explicitly requested.
  try {
    const generated = await generateWorkoutPlanWithGroq({
      goal: request.goal,
      durationMinutes: request.durationMinutes,
      noEquipment: true,
      smallSpace: true,
      martialArtsStyle,
      basketballStyle,
    });
    const plan = request.forceNewVariation ? { ...generated, id: createId("plan"), createdAt: new Date().toISOString() } : generated;
    await saveCachedPlan(cacheKey, plan, storage);
    await saveTodayPlanRef(dateKey, { cacheKey, planId: plan.id, ...requestRef }, storage);
    return { plan, source: "generated", cacheKey, reused: false };
  } catch (error) {
    // Fallback to cached plan (even on forced variation attempt) then bundled fallback.
    if (cached) {
      const plan = request.forceNewVariation ? makeVariation(cached.plan) : cached.plan;
      await saveCachedPlan(cacheKey, plan, storage);
      await saveTodayPlanRef(dateKey, { cacheKey, planId: plan.id, ...requestRef }, storage);
      return {
        plan,
        source: request.forceNewVariation ? "fallback" : "cache",
        cacheKey,
        reused: !request.forceNewVariation,
        notice: request.forceNewVariation
          ? "Could not generate a new variation right now. Showing a saved variation instead."
          : "Could not generate a new plan right now. Showing your saved plan instead.",
      };
    }

    const fallback = getFallbackPlan(request.goal, request.durationMinutes, martialArtsStyle, basketballStyle);
    if (!fallback) throw error;
    const plan = request.forceNewVariation ? makeVariation(fallback) : { ...fallback, id: createId("plan"), createdAt: new Date().toISOString() };
    await saveCachedPlan(cacheKey, plan, storage);
    await saveTodayPlanRef(dateKey, { cacheKey, planId: plan.id, ...requestRef }, storage);
    return {
      plan,
      source: "fallback",
      cacheKey,
      reused: false,
      notice: "Could not reach the workout generator. Using a safe offline plan for now.",
    };
  }
}

export async function getPlanById(planId: string, storage: StorageAdapter = browserStorage): Promise<WorkoutPlan | null> {
  return getCachedPlanById(planId, storage);
}
