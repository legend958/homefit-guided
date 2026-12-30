import type { WorkoutPlan } from "@/domain/types";

export const fallbackEndurance20: WorkoutPlan = {
  id: "fallback-endurance-20",
  goal: "endurance",
  durationMinutes: 20,
  title: "Steady Endurance Flow",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 20,
  rounds: 2,
  restBetweenExercisesSec: 20,
  schemaVersion: "v1",
  source: "fallback",
  exercises: [
    { exerciseId: "march-in-place", order: 1, workType: "timed", workSeconds: 45, restSeconds: 15, name: "March in Place", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/march-in-place.svg", alt: "Person marching in place" }, cues: ["Keep a steady rhythm.", "Swing arms naturally.", "Breathe in and out smoothly."], commonMistake: "Starting too fast.", modifications: ["Slow down and lower knees."] },
    { exerciseId: "step-jacks", order: 2, workType: "timed", workSeconds: 35, restSeconds: 20, name: "Step Jacks", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/step-jacks.svg", alt: "Person doing step jacks" }, cues: ["Step out one side at a time.", "Move arms comfortably.", "Maintain an easy pace you can sustain."], commonMistake: "Making movements too big.", modifications: ["Reduce arm range."] },
    { exerciseId: "sit-to-stand", order: 3, workType: "reps", reps: 12, restSeconds: 20, name: "Sit-to-Stand", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/sit-to-stand.svg", alt: "Person standing up from a chair" }, cues: ["Use a sturdy chair.", "Lean slightly forward and stand up.", "Sit down slowly with control."], commonMistake: "Plopping into the chair.", modifications: ["Use hands on thighs for support."] },
    { exerciseId: "wall-pushup", order: 4, workType: "reps", reps: 10, restSeconds: 20, name: "Wall Push-Up", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/wall-pushup.svg", alt: "Person doing wall push-ups" }, cues: ["Keep elbows at a comfortable angle.", "Lower slowly for control.", "Exhale as you push away."], commonMistake: "Holding breath.", modifications: ["Stand closer to the wall."] },
    { exerciseId: "standing-side-bends", order: 5, workType: "timed", workSeconds: 30, restSeconds: 15, name: "Standing Side Bends", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/side-bends.svg", alt: "Person doing side bends" }, cues: ["Stand tall with feet hip-width apart.", "Slide one hand down your side gently.", "Switch sides smoothly."], commonMistake: "Leaning forward instead of sideways.", modifications: ["Reduce range of motion."] },
    { exerciseId: "march-cooldown", order: 6, workType: "timed", workSeconds: 40, restSeconds: 30, name: "Easy March Cooldown", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/march-in-place.svg", alt: "Person marching slowly" }, cues: ["Slow your pace gradually.", "Breathe deeply and relax shoulders.", "Keep steps small and easy."], commonMistake: "Stopping abruptly.", modifications: ["March in place with very small steps."] }
  ],
};
