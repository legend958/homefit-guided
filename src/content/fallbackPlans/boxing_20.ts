import type { WorkoutPlan } from "@/domain/types";

export const fallbackBoxing20: WorkoutPlan = {
  id: "fallback-boxing-20",
  goal: "martial_arts_basics",
  martialArtsStyle: "boxing",
  durationMinutes: 20,
  title: "Boxing Basics (Shadow Practice)",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 20,
  rounds: 2,
  restBetweenExercisesSec: 20,
  schemaVersion: "v1",
  source: "fallback",
  focus: "boxing_shadow_basics",
  exercises: [
    { exerciseId: "boxing-stance-guard", order: 1, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Stance and Guard", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person in boxing stance" }, cues: ["Feet about shoulder-width apart, one foot slightly ahead.", "Hands up to protect cheeks, elbows tucked in.", "Keep knees soft and weight balanced."], commonMistake: "Standing too tall with locked knees.", modifications: ["Use a higher stance and smaller steps."], safetyNotes: ["No contact; move slowly and stay in control."] },
    { exerciseId: "jab-cross-shadow", order: 2, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Jab-Cross (Shadow)", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing jab and cross" }, cues: ["Extend lead hand straight, then bring it back to guard.", "Turn hips slightly for the cross, then reset.", "Exhale as you punch the air."], commonMistake: "Dropping hands after each punch.", modifications: ["Punch slowly and shorten reach."] },
    { exerciseId: "hook-uppercut-shadow", order: 3, workType: "timed", workSeconds: 35, restSeconds: 20, name: "Hooks and Uppercuts (Shadow)", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing hooks and uppercuts" }, cues: ["Keep elbows bent and punches compact.", "Rotate hips and shoulders gently.", "Return to guard after every strike."], commonMistake: "Swinging wide and losing balance.", modifications: ["Practice without rotation first, then add small turns."] },
    { exerciseId: "boxing-footwork-step", order: 4, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Step and Pivot Footwork", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing boxing footwork" }, cues: ["Step with the lead foot first, then follow.", "Stay light on feet in your small space.", "Keep guard up while moving."], commonMistake: "Crossing feet while stepping.", modifications: ["Make steps smaller and slower."] },
    { exerciseId: "slip-roll-shadow", order: 5, workType: "timed", workSeconds: 30, restSeconds: 20, name: "Slip and Roll (No Contact)", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing slips and rolls" }, cues: ["Bend knees slightly and move head off center line.", "Keep eyes forward and hands up.", "Move smoothly, not fast."], commonMistake: "Bending from the waist instead of knees.", modifications: ["Do small head movements only."] },
    { exerciseId: "shadow-boxing-flow", order: 6, workType: "timed", workSeconds: 45, restSeconds: 30, name: "Easy Shadow Boxing Flow", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person doing easy shadow boxing" }, cues: ["Combine jab, cross, and step at an easy pace.", "Breathe steadily and keep movements controlled.", "Stay within your space."], commonMistake: "Going too fast and losing form.", modifications: ["Use only footwork and jabs."] }
  ],
};
