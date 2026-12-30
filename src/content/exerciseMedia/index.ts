import type { Exercise, ExerciseVisual, PlanExercise, WorkoutPlan } from "@/domain/types";
import { getMotionBySlug, resolveMotionSlug } from "./catalog.mjs";
import type { ExerciseMotion } from "./motionCore.mjs";

export interface ExerciseMediaInput {
  exerciseId?: string;
  name?: string;
  bodyArea?: string;
  cues?: string[];
  goal?: string;
  martialArtsStyle?: string;
  basketballStyle?: string;
}

export interface ResolvedExerciseMedia {
  slug: string;
  name: string;
  gifSrc: string;
  svgSrc: string;
  alt: string;
  focusCue: string;
  motion: ExerciseMotion;
}

export function resolveExerciseMedia(input: ExerciseMediaInput): ResolvedExerciseMedia {
  const slug = resolveMotionSlug(input);
  const motion = getMotionBySlug(slug);
  const displayName = input.name && input.name.trim() ? input.name.trim() : motion.name;
  const focusCue = motion.focusCue || "Follow the guided movement at a steady, controlled pace.";
  return {
    slug: motion.slug,
    name: motion.name,
    gifSrc: `/media/exercises/${motion.slug}.gif`,
    svgSrc: `/media/exercises/${motion.slug}.svg`,
    alt: `${displayName} animated demonstration. ${focusCue}`,
    focusCue,
    motion,
  };
}

export function buildExerciseVisual(input: ExerciseMediaInput): ExerciseVisual {
  const media = resolveExerciseMedia(input);
  return {
    type: "animation",
    src: media.gifSrc,
    alt: media.alt,
  };
}

export function enrichPlanExerciseVisual(
  item: PlanExercise,
  context?: { goal?: string; martialArtsStyle?: string; basketballStyle?: string },
): PlanExercise {
  const media = resolveExerciseMedia({
    exerciseId: item.exerciseId,
    name: item.name,
    bodyArea: item.bodyArea,
    cues: item.cues,
    goal: context?.goal,
    martialArtsStyle: context?.martialArtsStyle,
    basketballStyle: context?.basketballStyle,
  });
  return {
    ...item,
    visual: {
      type: "animation",
      src: media.gifSrc,
      alt: media.alt,
    },
  };
}

export function enrichPlanVisuals(plan: WorkoutPlan): WorkoutPlan {
  if (!plan || !Array.isArray(plan.exercises)) return plan;
  return {
    ...plan,
    exercises: plan.exercises.map((ex) =>
      enrichPlanExerciseVisual(ex, {
        goal: plan.goal,
        martialArtsStyle: plan.martialArtsStyle,
        basketballStyle: plan.basketballStyle,
      }),
    ),
  };
}

export function enrichExerciseRecord(
  exercise: Exercise,
  context?: { goal?: string; martialArtsStyle?: string; basketballStyle?: string },
): Exercise {
  const media = resolveExerciseMedia({
    exerciseId: exercise.id,
    name: exercise.name,
    bodyArea: exercise.bodyArea,
    cues: exercise.cues,
    goal: context?.goal,
    martialArtsStyle: context?.martialArtsStyle,
    basketballStyle: context?.basketballStyle,
  });
  return {
    ...exercise,
    visual: {
      type: "animation",
      src: media.gifSrc,
      alt: media.alt,
    },
  };
}

export interface WorkoutMontageItem {
  slug: string;
  exerciseId: string;
  exerciseName: string;
  gifSrc: string;
  svgSrc: string;
  focusCue: string;
}

// Distinct movement demonstrations representing the workout as a whole (for hero previews).
export function getWorkoutMontageItems(
  plan: Pick<WorkoutPlan, "exercises" | "goal" | "martialArtsStyle" | "basketballStyle">,
  maxItems = 4,
): WorkoutMontageItem[] {
  const seen = new Set<string>();
  const items: WorkoutMontageItem[] = [];
  for (const ex of plan.exercises || []) {
    const media = resolveExerciseMedia({
      exerciseId: ex.exerciseId,
      name: ex.name,
      bodyArea: ex.bodyArea,
      cues: ex.cues,
      goal: plan.goal,
      martialArtsStyle: plan.martialArtsStyle,
      basketballStyle: plan.basketballStyle,
    });
    if (seen.has(media.slug)) continue;
    seen.add(media.slug);
    items.push({
      slug: media.slug,
      exerciseId: ex.exerciseId,
      exerciseName: ex.name,
      gifSrc: media.gifSrc,
      svgSrc: media.svgSrc,
      focusCue: media.focusCue,
    });
    if (items.length >= maxItems) break;
  }
  return items;
}
