import type { WorkoutPlan, Goal, DurationMinutes, MartialArtsStyle, BasketballStyle } from "@/domain/types";
import { validateWorkoutPlan } from "@/domain/validation";
import { enrichPlanVisuals } from "./exerciseMedia";
import { fallbackFatLoss20 } from "./fallbackPlans/fat_loss_20";
import { fallbackStrength20 } from "./fallbackPlans/strength_20";
import { fallbackStamina15 } from "./fallbackPlans/stamina_15";
import { fallbackEndurance20 } from "./fallbackPlans/endurance_20";
import { fallbackBoxing20 } from "./fallbackPlans/boxing_20";
import { fallbackMuayThai20 } from "./fallbackPlans/muay_thai_20";
import { BASKETBALL_FALLBACK_PLANS } from "./fallbackPlans/basketball";

export const fallbackPlans: WorkoutPlan[] = [
  fallbackFatLoss20,
  fallbackStrength20,
  fallbackStamina15,
  fallbackEndurance20,
  fallbackBoxing20,
  fallbackMuayThai20,
  ...BASKETBALL_FALLBACK_PLANS,
].map(enrichPlanVisuals);

export function getFallbackPlans(): WorkoutPlan[] {
  return fallbackPlans;
}

export function getFallbackPlan(
  goal: Goal,
  durationMinutes: DurationMinutes,
  martialArtsStyle?: MartialArtsStyle,
  basketballStyle?: BasketballStyle,
): WorkoutPlan | undefined {
  if (goal === "martial_arts_basics") {
    const style = martialArtsStyle ?? "boxing";
    const exact = fallbackPlans.find(
      (p) => p.goal === goal && p.durationMinutes === durationMinutes && p.martialArtsStyle === style,
    );
    if (exact) return exact;
    return fallbackPlans.find((p) => p.goal === goal && p.martialArtsStyle === style) ?? fallbackBoxing20;
  }
  if (goal === "basketball_workout") {
    const style = basketballStyle ?? "basketball_fundamentals";
    const exact = fallbackPlans.find(
      (p) => p.goal === goal && p.durationMinutes === durationMinutes && p.basketballStyle === style,
    );
    if (exact) return exact;
    return (
      fallbackPlans.find((p) => p.goal === goal && p.basketballStyle === style) ??
      BASKETBALL_FALLBACK_PLANS[0]
    );
  }
  const exact = fallbackPlans.find((p) => p.goal === goal && p.durationMinutes === durationMinutes);
  if (exact) return exact;
  return fallbackPlans.find((p) => p.goal === goal) ?? fallbackPlans[0];
}

export function validateFallbackPlans(): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  for (const plan of fallbackPlans) {
    const result = validateWorkoutPlan(plan);
    if (!result.ok) {
      errors.push(`${plan.id}: ${result.issues.map((i) => `${i.path} ${i.message}`).join("; ")}`);
    }
  }
  return { ok: errors.length === 0, errors };
}
