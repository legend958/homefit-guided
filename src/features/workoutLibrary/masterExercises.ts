import type { PlanExercise, WorkoutPlan } from "@/domain/types";

// Exercise data lives only in ./master_exercises.json next to its vector_gifs/ folder.
// Nothing below hardcodes or duplicates exercise records.
const LIBRARY_BASE = new URL(
  "workout_complete_vector_library_93/",
  new URL(import.meta.env.BASE_URL || "./", typeof window === "undefined" ? "http://localhost/" : window.location.origin),
).href;
export const MASTER_EXERCISES_URL = new URL("./master_exercises.json", LIBRARY_BASE).href;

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
  const response = await fetcher(sourceUrl);
  if (!response.ok) throw new Error(`Could not load master_exercises.json (${response.status}).`);
  const data = (await response.json()) as Record<string, unknown>;
  if (!Array.isArray(data?.exercises)) throw new Error("master_exercises.json is missing an exercises array.");

  const exercises = data.exercises.filter(isMasterExercise);
  const categories = Array.isArray(data.categories)
    ? data.categories.filter((c): c is string => typeof c === "string")
    : [...new Set(exercises.map((e) => e.category))];
  const tiers = data.difficulty_tiers && typeof data.difficulty_tiers === "object"
    ? Object.keys(data.difficulty_tiers as Record<string, unknown>)
    : [];
  const levels = tiers.length > 0 ? tiers : [...new Set(exercises.map((e) => e.level))];

  return { sourceUrl, exercises, categories, levels };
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
