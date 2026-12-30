export type Goal = "fat_loss" | "strength" | "stamina" | "endurance" | "martial_arts_basics" | "basketball_workout";

export type DurationMinutes = 15 | 20 | 30;
export type MartialArtsStyle = "boxing" | "muay_thai";
export type BasketballStyle = "basketball_fundamentals" | "basketball_speed";

export type WorkType = "timed" | "reps";

export type ExerciseVisualType = "illustration" | "animation" | "image";

export type SessionStatus = "active" | "completed" | "abandoned";

export type ExerciseProgressStatus = "pending" | "completed" | "skipped";

export type EffortRating = "easy" | "just_right" | "hard";

export interface ExerciseVisual {
  type: ExerciseVisualType;
  src: string;
  alt: string;
}

export interface Exercise {
  id: string;
  name: string;
  bodyArea: string;
  visual: ExerciseVisual;
  cues: string[];
  commonMistake: string;
  modifications: string[];
  safetyNotes?: string[];
}

export interface PlanExercise {
  exerciseId: string;
  order: number;
  workType: WorkType;
  workSeconds?: number;
  reps?: number;
  restSeconds: number;
  // Denormalized guidance for generated plans (keeps player simple/offline).
  name: string;
  bodyArea: string;
  visual: ExerciseVisual;
  cues: string[];
  commonMistake: string;
  modifications: string[];
  safetyNotes?: string[];
}

export interface WorkoutPlan {
  id: string;
  goal: Goal;
  durationMinutes: DurationMinutes;
  title: string;
  level: "beginner";
  equipment: "none";
  environment: "indoor_small_space";
  estimatedDurationMinutes: number;
  rounds: number;
  restBetweenExercisesSec: number;
  exercises: PlanExercise[];
  createdAt?: string;
  source?: "generated" | "fallback";
  schemaVersion: string;
  martialArtsStyle?: MartialArtsStyle;
  basketballStyle?: BasketballStyle;
  focus?: string;
}

export interface SessionExerciseProgress {
  exerciseId: string;
  status: ExerciseProgressStatus;
  elapsedSeconds?: number;
}

export interface SessionRecord {
  id: string;
  planId: string;
  goal: Goal;
  durationMinutes: DurationMinutes;
  startedAt: string;
  completedAt?: string;
  status: SessionStatus;
  effortRating?: EffortRating;
  exerciseProgress: SessionExerciseProgress[];
}

export interface UserPreferences {
  goal: Goal;
  durationMinutes: DurationMinutes;
  noEquipment: true;
  smallSpace: true;
  lastSelectedAt: string;
  martialArtsStyle?: MartialArtsStyle;
  basketballStyle?: BasketballStyle;
}

export const GOALS: { value: Goal; label: string; description: string }[] = [
  { value: "fat_loss", label: "Fat loss", description: "Steady calorie-burning movement" },
  { value: "strength", label: "Strength", description: "Build control and muscle" },
  { value: "stamina", label: "Stamina", description: "Keep your energy up" },
  { value: "endurance", label: "Endurance", description: "Go longer with confidence" },
  { value: "martial_arts_basics", label: "Martial arts basics (shadow practice)", description: "No-contact Boxing or Muay Thai fundamentals" },
  { value: "basketball_workout", label: "Basketball workout", description: "Home footwork, strength, first-step speed, and braking control" },
];

export const MARTIAL_ARTS_STYLES: { value: MartialArtsStyle; label: string }[] = [
  { value: "boxing", label: "Boxing" },
  { value: "muay_thai", label: "Muay Thai" },
];

export const BASKETBALL_STYLES: { value: BasketballStyle; label: string; caption: string }[] = [
  { value: "basketball_fundamentals", label: "Basketball workout", caption: "Footwork, balance & strength emphasis" },
  { value: "basketball_speed", label: "Basketball workout", caption: "Acceleration & deceleration emphasis" },
];

export const DURATIONS: DurationMinutes[] = [15, 20, 30];

export const PLAN_SCHEMA_VERSION = "v1";
