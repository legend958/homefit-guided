import type { WorkoutPlan } from "@/domain/types";

export const fallbackStamina15: WorkoutPlan = {
  id: "fallback-stamina-15",
  goal: "stamina",
  durationMinutes: 15,
  title: "Stamina Builder",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 15,
  rounds: 2,
  restBetweenExercisesSec: 15,
  schemaVersion: "v1",
  source: "fallback",
  exercises: [
    { exerciseId: "step-touches", order: 1, workType: "timed", workSeconds: 35, restSeconds: 15, name: "Step Touches", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/step-touches.svg", alt: "Person stepping side to side" }, cues: ["Step side to side with soft knees.", "Add gentle arm swings.", "Keep breathing steady."], commonMistake: "Locking knees.", modifications: ["Reduce step width."] },
    { exerciseId: "high-knees-march", order: 2, workType: "timed", workSeconds: 30, restSeconds: 15, name: "High Knees March", bodyArea: "Cardio", visual: { type: "illustration", src: "/media/exercises/high-knees.svg", alt: "Person marching with high knees" }, cues: ["Lift knees to a comfortable level.", "Pump arms naturally.", "Stay light on your feet."], commonMistake: "Holding your breath.", modifications: ["March slower with lower knees."] },
    { exerciseId: "bodyweight-squat", order: 3, workType: "reps", reps: 12, restSeconds: 15, name: "Bodyweight Squat", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/bodyweight-squat.svg", alt: "Person doing a squat" }, cues: ["Sit hips back and down.", "Keep chest lifted.", "Press through heels to stand."], commonMistake: "Rushing reps.", modifications: ["Do half squats."] },
    { exerciseId: "standing-punches", order: 4, workType: "timed", workSeconds: 35, restSeconds: 15, name: "Standing Punches", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/standing-punches.svg", alt: "Person doing gentle punches in place" }, cues: ["Stand with feet planted.", "Punch forward gently and control the return.", "Keep shoulders relaxed."], commonMistake: "Locking elbows.", modifications: ["Punch slower with shorter range."] },
    { exerciseId: "glute-bridge", order: 5, workType: "reps", reps: 10, restSeconds: 20, name: "Glute Bridge", bodyArea: "Glutes", visual: { type: "illustration", src: "/media/exercises/glute-bridge.svg", alt: "Person doing a glute bridge" }, cues: ["Press through heels.", "Lift hips smoothly.", "Pause briefly at top."], commonMistake: "Overarching lower back.", modifications: ["Lower range of motion."] }
  ],
};
