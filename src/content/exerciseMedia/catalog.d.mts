import type { ExerciseMotion } from "./motionCore.mjs";

export interface MotionLookupExercise {
  exerciseId?: string;
  name?: string;
  bodyArea?: string;
  cues?: string[];
  goal?: string;
  martialArtsStyle?: string;
  basketballStyle?: string;
}

export const ALL_MOTIONS: ExerciseMotion[];
export const MOTION_BY_SLUG: Record<string, ExerciseMotion>;
export const ALIAS_TO_SLUG: Record<string, string>;
export function resolveMotionSlug(exercise?: MotionLookupExercise): string;
export function getMotionBySlug(slug: string): ExerciseMotion;
