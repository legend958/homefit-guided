import type { WorkoutPlan } from "@/domain/types";

export const fallbackStrength20: WorkoutPlan = {
  id: "fallback-strength-20",
  goal: "strength",
  durationMinutes: 20,
  title: "Strength Starter",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 20,
  rounds: 2,
  restBetweenExercisesSec: 25,
  schemaVersion: "v1",
  source: "fallback",
  exercises: [
    { exerciseId: "chair-squat", order: 1, workType: "reps", reps: 10, restSeconds: 25, name: "Chair Squat", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/chair-squat.svg", alt: "Person squatting to a chair" }, cues: ["Feet hip-width apart.", "Sit back slowly, then stand tall.", "Keep knees over toes."], commonMistake: "Dropping into the chair too fast.", modifications: ["Use hands on thighs for support."] },
    { exerciseId: "wall-pushup", order: 2, workType: "reps", reps: 10, restSeconds: 25, name: "Wall Push-Up", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/wall-pushup.svg", alt: "Person doing a wall push-up" }, cues: ["Hands shoulder-width on wall.", "Body stays straight from head to heels.", "Press evenly through both palms."], commonMistake: "Sagging hips.", modifications: ["Move feet closer to the wall."] },
    { exerciseId: "glute-bridge", order: 3, workType: "reps", reps: 12, restSeconds: 25, name: "Glute Bridge", bodyArea: "Glutes", visual: { type: "illustration", src: "/media/exercises/glute-bridge.svg", alt: "Person doing a glute bridge" }, cues: ["Knees bent, feet flat.", "Lift hips until shoulders to knees form a line.", "Lower with control."], commonMistake: "Pushing through toes instead of heels.", modifications: ["Reduce lift height."] },
    { exerciseId: "bird-dog", order: 4, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Bird Dog", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/bird-dog.svg", alt: "Person performing bird dog on hands and knees" }, cues: ["Start on hands and knees.", "Extend opposite arm and leg slowly.", "Keep hips level."], commonMistake: "Twisting hips to the side.", modifications: ["Extend only the leg or only the arm."] },
    { exerciseId: "standing-calf-raise", order: 5, workType: "reps", reps: 12, restSeconds: 20, name: "Standing Calf Raise", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/calf-raise.svg", alt: "Person doing calf raises" }, cues: ["Stand tall holding a wall for balance if needed.", "Lift heels slowly.", "Lower with control."], commonMistake: "Bouncing at the bottom.", modifications: ["Keep toes on floor and do smaller lifts."] },
    { exerciseId: "dead-bug", order: 6, workType: "timed", workSeconds: 30, restSeconds: 30, name: "Dead Bug", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/dead-bug.svg", alt: "Person doing dead bug exercise" }, cues: ["Lie on back with knees above hips.", "Move opposite arm and leg slowly.", "Keep lower back gently pressed down."], commonMistake: "Moving too fast and arching back.", modifications: ["Tap feet to floor instead of extending legs."] }
  ],
};
