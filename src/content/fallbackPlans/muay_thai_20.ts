import type { WorkoutPlan } from "@/domain/types";

export const fallbackMuayThai20: WorkoutPlan = {
  id: "fallback-muay-thai-20",
  goal: "martial_arts_basics",
  martialArtsStyle: "muay_thai",
  durationMinutes: 20,
  title: "Muay Thai Basics (Shadow Practice)",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 20,
  rounds: 2,
  restBetweenExercisesSec: 20,
  schemaVersion: "v1",
  source: "fallback",
  focus: "muay_thai_shadow_basics",
  exercises: [
    { exerciseId: "muay-thai-stance", order: 1, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Muay Thai Stance and Guard", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person in Muay Thai stance" }, cues: ["Stand tall with feet shoulder-width apart and one foot forward.", "Hands up, elbows ready to protect ribs.", "Stay light and balanced for small movements."], commonMistake: "Leaning too far forward.", modifications: ["Narrow your stance slightly for balance."], safetyNotes: ["No contact; keep kicks low and controlled."] },
    { exerciseId: "jab-cross-elbow-shadow", order: 2, workType: "timed", workSeconds: 40, restSeconds: 20, name: "Jab, Cross, Elbow (Shadow)", bodyArea: "Upper body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing punches and elbow motion" }, cues: ["Throw jab and cross, then a short controlled elbow motion.", "Keep elbow movements small and safe in your space.", "Return to guard each time."], commonMistake: "Over-rotating in a tight space.", modifications: ["Skip elbows and repeat jab-cross only."] },
    { exerciseId: "teep-balance", order: 3, workType: "reps", reps: 10, restSeconds: 20, name: "Teep Balance Drill", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing a low teep balance drill" }, cues: ["Lift knee slowly, extend foot forward at low height.", "Pull foot back and place it down with control.", "Use a wall for balance if needed."], commonMistake: "Kicking high or fast.", modifications: ["Do knee lifts only without extending the foot."], safetyNotes: ["Keep kicks low (shin/knee height max) and slow."] },
    { exerciseId: "knee-guard-shadow", order: 4, workType: "timed", workSeconds: 35, restSeconds: 20, name: "Knee and Guard Reset (Shadow)", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing knee lift and guard" }, cues: ["Lift knee gently while keeping hands up.", "Keep torso upright and core engaged.", "Step down softly and reset stance."], commonMistake: "Pulling the body down while lifting knee.", modifications: ["Lift knee only a small amount."] },
    { exerciseId: "muay-thai-footwork", order: 5, workType: "timed", workSeconds: 35, restSeconds: 20, name: "Forward-Back Footwork", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing Muay Thai footwork" }, cues: ["Take small steps forward and back.", "Keep guard up and shoulders relaxed.", "Stay inside your small space."], commonMistake: "Taking long steps and losing balance.", modifications: ["March in place while holding guard."] },
    { exerciseId: "muay-thai-shadow-flow", order: 6, workType: "timed", workSeconds: 45, restSeconds: 30, name: "Easy Muay Thai Shadow Flow", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "Person practicing easy Muay Thai shadow flow" }, cues: ["Combine guard, step, and one technique at a time.", "Move slowly with control and steady breathing.", "Focus on form, not speed."], commonMistake: "Rushing combinations.", modifications: ["Use stance and footwork only."] }
  ],
};
