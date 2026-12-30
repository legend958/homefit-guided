import type { PlanExercise, WorkoutPlan } from "@/domain/types";
import { loadExerciseData, MASTER_EXERCISES_URL } from "./data.js";

export { MASTER_EXERCISES_URL };

export interface MasterExercise {
  id: string;
  name: string;
  category: string;
  level: string;
  mode: string;
  target_value: number;
  unit?: string;
  rest_sec: number;
  form_cue?: string;
  gif_path: string;
  tier?: string;
  focus_tags?: string[];
  equipment?: string;
  environment?: string;
}

export interface MasterExerciseLibrary {
  sourceUrl: string;
  exercises: MasterExercise[];
  categories: string[];
  levels: string[];
}

export interface ExerciseFilter {
  category?: string;
  level?: string;
}

function isMasterExercise(value: unknown): value is MasterExercise {
  if (!value || typeof value !== "object") return false;
  const ex = value as Record<string, unknown>;
  return (
    typeof ex.id === "string" &&
    typeof ex.name === "string" &&
    typeof ex.category === "string" &&
    typeof ex.level === "string" &&
    typeof ex.gif_path === "string"
  );
}

export function resolveGifUrl(gifPath: string, sourceUrl: string = MASTER_EXERCISES_URL): string {
  return new URL(gifPath, sourceUrl).href;
}

export async function loadMasterExerciseLibrary(
  fetcher: typeof fetch = fetch,
  sourceUrl: string = MASTER_EXERCISES_URL,
): Promise<MasterExerciseLibrary> {
  const data = await loadExerciseData(fetcher, sourceUrl);
  return { ...data, exercises: data.exercises.filter(isMasterExercise) };
}

export function filterMasterExercises(exercises: MasterExercise[], filter: ExerciseFilter): MasterExercise[] {
  const { category, level } = filter;
  return exercises.filter(
    (ex) =>
      (!category || category === "ALL" || ex.category === category) &&
      (!level || level === "ALL" || ex.level === level),
  );
}

export function toLibraryPlan(
  exercises: MasterExercise[],
  sourceUrl: string = MASTER_EXERCISES_URL,
  title?: string,
): WorkoutPlan {
  const planExercises: PlanExercise[] = exercises.map((ex, index) => {
    const gifSrc = resolveGifUrl(ex.gif_path, sourceUrl);
    const isTimed = ex.mode === "timer";
    const value = Number(ex.target_value) || 30;
    return {
      exerciseId: ex.id,
      order: index + 1,
      workType: isTimed ? "timed" : "reps",
      ...(isTimed ? { workSeconds: value } : { reps: value }),
      restSeconds: Number(ex.rest_sec) || 0,
      name: ex.name,
      bodyArea: ex.category,
      visual: { type: "animation", src: gifSrc, alt: `${ex.name} animated demonstration` },
      cues: ex.form_cue ? [ex.form_cue] : [],
      commonMistake: "",
      modifications: [],
    };
  });

  return {
    id: `library-${sourceUrl}`,
    goal: "strength",
    durationMinutes: 15,
    title: title || "Workout Library",
    level: "beginner",
    equipment: "none",
    environment: "indoor_small_space",
    estimatedDurationMinutes: 15,
    rounds: 1,
    restBetweenExercisesSec: 0,
    exercises: planExercises,
    source: "fallback",
    schemaVersion: "v1",
  };
}
