import type { BasketballStyle, DurationMinutes, WorkoutPlan } from "@/domain/types";

type BasketballExerciseDef = {
  slug: string;
  name: string;
  bodyArea: string;
  workType?: "timed" | "reps";
  defaultWorkSeconds?: number;
  defaultReps?: number;
  cues: string[];
  commonMistake: string;
  modifications: string[];
  safetyNotes?: string[];
};

const EXERCISES: Record<string, BasketballExerciseDef> = {
  // Footwork & balance
  "basketball-athletic-stance": {
    slug: "basketball-athletic-stance",
    name: "Basketball Athletic Stance",
    bodyArea: "Full body",
    cues: [
      "Feet slightly wider than hips, one foot ahead, knees softly bent.",
      "Weight stays on the balls of your feet with a tall chest and relaxed shoulders.",
      "Hands stay ready at chest height while you breathe steadily.",
    ],
    commonMistake: "Standing too tall with locked knees or heels glued to the floor.",
    modifications: ["Use a higher, more comfortable bend and hold for fewer seconds."],
    safetyNotes: ["Keep the movement small and quiet on a non-slippery surface."],
  },
  "defensive-slide": {
    slug: "defensive-slide",
    name: "Defensive Lateral Slide",
    bodyArea: "Lower body",
    cues: [
      "Stay low with feet wide and knees tracking over your toes.",
      "Push off the outside foot and slide sideways without crossing your feet.",
      "Keep your chest up and hands ready as you change direction.",
    ],
    commonMistake: "Crossing feet or letting knees cave inward during the slide.",
    modifications: ["Shorten the slide distance and take slower, smaller steps."],
    safetyNotes: ["Clear the area around you and stay within your small space."],
  },
  "closeout-footwork": {
    slug: "closeout-footwork",
    name: "Closeout Footwork",
    bodyArea: "Full body",
    cues: [
      "Take short, choppy steps forward while staying low and balanced.",
      "Sit your hips back and lift one hand high as if contesting a shot.",
      "Step back under control without leaning past your toes.",
    ],
    commonMistake: "Leaning forward at the waist or stepping too far in one stride.",
    modifications: ["Make the approach half as long and keep both hands near chest height."],
    safetyNotes: ["No jumping needed; stay light and quiet on your feet."],
  },
  "pivot-jab-step": {
    slug: "pivot-jab-step",
    name: "Pivot and Jab Step",
    bodyArea: "Lower body",
    cues: [
      "Keep your pivot foot planted on the ball of the foot as you turn.",
      "Jab your lead foot a short distance forward and bring it right back.",
      "Square your hips and shoulders after each pivot.",
    ],
    commonMistake: "Twisting with a flat, stuck pivot foot that strains the knee.",
    modifications: ["Turn only a quarter of the way and rest between repetitions."],
    safetyNotes: ["Move slowly at first and keep the pivot smooth."],
  },
  "single-leg-balance-reach": {
    slug: "single-leg-balance-reach",
    name: "Single-Leg Balance Reach",
    bodyArea: "Core & balance",
    cues: [
      "Stand tall on one foot with a soft knee and steady gaze ahead.",
      "Hinge from the hips and reach the opposite hand forward for counterbalance.",
      "Return to standing slowly, then switch legs.",
    ],
    commonMistake: "Letting the standing knee lock or the hip drop to one side.",
    modifications: ["Keep a hand near a wall for light support or reduce the reach."],
    safetyNotes: ["Pause if you feel unsteady and rest before switching sides."],
  },
  "drop-step-turn": {
    slug: "drop-step-turn",
    name: "Drop Step and Hip Turn",
    bodyArea: "Lower body",
    cues: [
      "Start in a low athletic stance with weight evenly distributed.",
      "Step back at a slight angle and turn your hips and chest with the step.",
      "Square back up and recover to your starting stance.",
    ],
    commonMistake: "Turning only the shoulders while the feet and hips stay stuck.",
    modifications: ["Take a smaller step back and slow down the turn."],
    safetyNotes: ["Use a clear, flat area and keep the turn controlled."],
  },

  // Strength training
  "basketball-squat-calf-raise": {
    slug: "basketball-squat-calf-raise",
    name: "Basketball Squat to Calf Raise",
    bodyArea: "Legs & calves",
    cues: [
      "Sit hips back and down with your chest tall and knees over your toes.",
      "Drive through the whole foot to stand, then rise onto the balls of your feet.",
      "Lower your heels softly and repeat with steady rhythm.",
    ],
    commonMistake: "Rushing the squat or letting knees cave inward as you rise.",
    modifications: ["Squat only part of the way down and skip the calf raise."],
    safetyNotes: ["Keep the movement smooth and quiet; no jump required."],
  },
  "split-squat-drive": {
    slug: "split-squat-drive",
    name: "Split Squat Drive",
    bodyArea: "Legs & glutes",
    cues: [
      "Stagger your feet and lower straight down with a soft back knee.",
      "Push through the front heel to stand tall without shifting sideways.",
      "Switch lead legs halfway through the interval.",
    ],
    commonMistake: "Leaning forward over the front knee or dropping the back knee hard.",
    modifications: ["Shorten the stance and lower only a few inches."],
    safetyNotes: ["Use a wall for light balance support if needed."],
  },
  "basketball-lateral-lunge": {
    slug: "basketball-lateral-lunge",
    name: "Basketball Lateral Lunge",
    bodyArea: "Hips & legs",
    cues: [
      "Step wide to one side and sit your hips back over the bending knee.",
      "Keep the opposite leg straight and both feet pointing forward.",
      "Push through the lunging foot to return to center, then switch sides.",
    ],
    commonMistake: "Bending sideways at the waist instead of sitting back into the hip.",
    modifications: ["Take a smaller step sideways and lower less deeply."],
    safetyNotes: ["Move within arm's length of your starting spot."],
  },
  "ankle-stiffness-bounce": {
    slug: "ankle-stiffness-bounce",
    name: "Ankle Stiffness Bounce",
    bodyArea: "Calves & ankles",
    cues: [
      "Keep knees softly bent and ankles firm as you pop lightly onto the balls of your feet.",
      "Land quietly with soft knees and absorb through the whole foot.",
      "Keep the bounce small and rhythmic rather than high.",
    ],
    commonMistake: "Stiffening the knees and landing heavily on flat feet.",
    modifications: ["Replace the bounce with a slow heel raise and lower."],
    safetyNotes: ["Low-impact option: stay on the floor and lift heels only."],
  },
  "glute-bridge": {
    slug: "glute-bridge",
    name: "Glute Bridge Hip Drive",
    bodyArea: "Glutes & core",
    cues: [
      "Lie on your back with knees bent and feet flat, hip-width apart.",
      "Brace your core and lift your hips until shoulders, hips, and knees align.",
      "Lower slowly and keep your ribs down throughout.",
    ],
    commonMistake: "Arching the lower back to lift higher instead of squeezing the glutes.",
    modifications: ["Reduce the lift height and pause briefly at the top."],
    safetyNotes: ["Use a mat or padded surface for comfort."],
  },
  plank: {
    slug: "plank",
    name: "Basketball Plank Hold",
    bodyArea: "Core",
    cues: [
      "Place forearms under shoulders and step feet back into a straight line.",
      "Brace your abdominals and squeeze your glutes without sagging the hips.",
      "Breathe steadily while holding a tall, solid shape.",
    ],
    commonMistake: "Letting the hips drop or rising too high into a pike.",
    modifications: ["Hold on your knees or shorten the hold time."],
    safetyNotes: ["Stop if you feel strain in your lower back."],
  },
  "wall-pushup": {
    slug: "wall-pushup",
    name: "Wall Push-Up",
    bodyArea: "Chest & arms",
    cues: [
      "Place hands on the wall at chest height, slightly wider than shoulders.",
      "Keep your body in a straight line as you bend your elbows toward the wall.",
      "Push back to the start without shrugging your shoulders.",
    ],
    commonMistake: "Letting the hips sink or flaring the elbows straight out.",
    modifications: ["Stand closer to the wall to make the press easier."],
    safetyNotes: ["Use a sturdy wall and a non-slip floor."],
  },

  // Acceleration (first step)
  "first-step-drive": {
    slug: "first-step-drive",
    name: "First Step Drive",
    bodyArea: "Full body",
    cues: [
      "Load low in athletic stance with your chest slightly ahead of your hips.",
      "Push the floor away through your back foot on the first step.",
      "Land in a balanced position and reset before the next drive.",
    ],
    commonMistake: "Standing up before pushing off or taking an oversized first stride.",
    modifications: ["Reduce the drive to a short, controlled step in place."],
    safetyNotes: ["Stay within a step of your starting spot and land softly."],
  },
  "staggered-start-steps": {
    slug: "staggered-start-steps",
    name: "Staggered Start Steps",
    bodyArea: "Lower body",
    cues: [
      "Start with one foot ahead, knees bent, and a slight forward lean.",
      "Punch the front knee forward and push off the back foot.",
      "Switch feet smoothly and keep your steps quick but under control.",
    ],
    commonMistake: "Leaning from the waist or crossing feet when switching.",
    modifications: ["Keep both steps small and stay nearly in place."],
    safetyNotes: ["Keep the surface clear and move at a comfortable speed."],
  },
  "lateral-first-step-push": {
    slug: "lateral-first-step-push",
    name: "Lateral First Step Push",
    bodyArea: "Hips & legs",
    cues: [
      "Start in a low wide stance with hands ready at chest height.",
      "Push the floor away sideways with your outside foot for a quick first step.",
      "Land wide, absorb with soft knees, then push the other way.",
    ],
    commonMistake: "Standing tall before pushing or stepping too far sideways.",
    modifications: ["Keep the lateral step short and move at half speed."],
    safetyNotes: ["Leave enough clear space to step safely in both directions."],
  },

  // Deceleration (braking & re-acceleration)
  "deceleration-stick": {
    slug: "deceleration-stick",
    name: "Deceleration and Stick",
    bodyArea: "Legs & core",
    cues: [
      "Drive forward a short step, then place your braking foot ahead of your hips.",
      "Sit back into soft knees and hold a still, balanced stick for two counts.",
      "Re-accelerate with a short controlled step after every stick.",
    ],
    commonMistake: "Stopping with stiff knees or letting the torso tip forward past the foot.",
    modifications: ["Use a shorter approach and deeper knee bend with no speed build."],
    safetyNotes: ["Land quietly and keep the drill small enough for your room."],
  },
  "jump-stop-balance": {
    slug: "jump-stop-balance",
    name: "Jump Stop and Balance",
    bodyArea: "Lower body & balance",
    cues: [
      "Pop only a few inches and land on both feet at the same time.",
      "Widen your feet and let your knees absorb the landing quietly.",
      "Hold hands up ready and stay still before resetting.",
    ],
    commonMistake: "Landing one foot at a time or dropping into deep knee valgus.",
    modifications: ["Skip the pop and practice a quick two-foot step stop instead."],
    safetyNotes: ["Low-impact option: slide into the stop with feet on the floor."],
  },
  "brake-reaccelerate-cut": {
    slug: "brake-reaccelerate-cut",
    name: "Brake and Re-Accelerate",
    bodyArea: "Full body",
    cues: [
      "Build a short controlled burst, then plant your outside foot firmly.",
      "Drop your hips and change angle under control before pushing off again.",
      "Keep your head up and your steps quick after each brake.",
    ],
    commonMistake: "Trying to change direction with straight legs and a tall torso.",
    modifications: ["Reduce the burst to two short steps and turn only slightly."],
    safetyNotes: ["Stay within your space and prioritize quiet, controlled landings."],
  },

  // Warm-up & cool-down
  "march-in-place": {
    slug: "march-in-place",
    name: "March in Place",
    bodyArea: "Full body",
    cues: [
      "Lift one knee at a time to a comfortable height with tall posture.",
      "Swing your arms gently and breathe at an easy pace.",
      "Keep your steps quiet and controlled.",
    ],
    commonMistake: "Slouching or lifting knees too high too quickly.",
    modifications: ["March slower with smaller knee lifts."],
  },
  "standing-stretch": {
    slug: "standing-stretch",
    name: "Standing Cool-Down Stretch",
    bodyArea: "Full body",
    cues: [
      "Reach overhead and lengthen through your sides while breathing slowly.",
      "Roll your shoulders down and relax your jaw and hands.",
      "Let your heart rate settle before finishing.",
    ],
    commonMistake: "Holding your breath or forcing a deeper reach.",
    modifications: ["Keep arms at shoulder height and focus on slow breathing."],
  },
};

type Step = { slug: string; seconds: number; rest?: number };

const FUNDAMENTALS_15: Step[] = [
  { slug: "march-in-place", seconds: 45, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 60, rest: 15 },
  { slug: "defensive-slide", seconds: 60, rest: 15 },
  { slug: "closeout-footwork", seconds: 55, rest: 15 },
  { slug: "single-leg-balance-reach", seconds: 55, rest: 15 },
  { slug: "basketball-squat-calf-raise", seconds: 60, rest: 15 },
  { slug: "glute-bridge", seconds: 60, rest: 15 },
  { slug: "first-step-drive", seconds: 40, rest: 15 },
  { slug: "deceleration-stick", seconds: 45, rest: 15 },
  { slug: "standing-stretch", seconds: 60, rest: 0 },
];

const FUNDAMENTALS_20: Step[] = [
  { slug: "march-in-place", seconds: 50, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 60, rest: 15 },
  { slug: "defensive-slide", seconds: 65, rest: 15 },
  { slug: "closeout-footwork", seconds: 60, rest: 15 },
  { slug: "pivot-jab-step", seconds: 55, rest: 15 },
  { slug: "single-leg-balance-reach", seconds: 55, rest: 15 },
  { slug: "drop-step-turn", seconds: 55, rest: 15 },
  { slug: "basketball-squat-calf-raise", seconds: 65, rest: 15 },
  { slug: "split-squat-drive", seconds: 60, rest: 15 },
  { slug: "glute-bridge", seconds: 55, rest: 15 },
  { slug: "first-step-drive", seconds: 45, rest: 15 },
  { slug: "deceleration-stick", seconds: 50, rest: 15 },
  { slug: "standing-stretch", seconds: 60, rest: 0 },
];

const FUNDAMENTALS_30: Step[] = [
  { slug: "march-in-place", seconds: 60, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 70, rest: 20 },
  { slug: "defensive-slide", seconds: 70, rest: 20 },
  { slug: "closeout-footwork", seconds: 65, rest: 20 },
  { slug: "pivot-jab-step", seconds: 65, rest: 20 },
  { slug: "single-leg-balance-reach", seconds: 65, rest: 20 },
  { slug: "drop-step-turn", seconds: 65, rest: 20 },
  { slug: "basketball-squat-calf-raise", seconds: 70, rest: 20 },
  { slug: "split-squat-drive", seconds: 70, rest: 20 },
  { slug: "basketball-lateral-lunge", seconds: 65, rest: 20 },
  { slug: "ankle-stiffness-bounce", seconds: 55, rest: 20 },
  { slug: "glute-bridge", seconds: 65, rest: 20 },
  { slug: "plank", seconds: 50, rest: 20 },
  { slug: "wall-pushup", seconds: 55, rest: 20 },
  { slug: "first-step-drive", seconds: 55, rest: 20 },
  { slug: "staggered-start-steps", seconds: 50, rest: 20 },
  { slug: "deceleration-stick", seconds: 60, rest: 20 },
  { slug: "jump-stop-balance", seconds: 55, rest: 20 },
  { slug: "brake-reaccelerate-cut", seconds: 55, rest: 20 },
  { slug: "standing-stretch", seconds: 90, rest: 0 },
];

const SPEED_15: Step[] = [
  { slug: "march-in-place", seconds: 45, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 50, rest: 15 },
  { slug: "first-step-drive", seconds: 50, rest: 15 },
  { slug: "staggered-start-steps", seconds: 50, rest: 15 },
  { slug: "deceleration-stick", seconds: 55, rest: 15 },
  { slug: "jump-stop-balance", seconds: 50, rest: 15 },
  { slug: "defensive-slide", seconds: 55, rest: 15 },
  { slug: "basketball-squat-calf-raise", seconds: 55, rest: 15 },
  { slug: "single-leg-balance-reach", seconds: 50, rest: 15 },
  { slug: "standing-stretch", seconds: 60, rest: 0 },
];

const SPEED_20: Step[] = [
  { slug: "march-in-place", seconds: 50, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 55, rest: 15 },
  { slug: "first-step-drive", seconds: 55, rest: 15 },
  { slug: "staggered-start-steps", seconds: 55, rest: 15 },
  { slug: "lateral-first-step-push", seconds: 55, rest: 15 },
  { slug: "deceleration-stick", seconds: 60, rest: 15 },
  { slug: "jump-stop-balance", seconds: 55, rest: 15 },
  { slug: "brake-reaccelerate-cut", seconds: 55, rest: 15 },
  { slug: "defensive-slide", seconds: 60, rest: 15 },
  { slug: "closeout-footwork", seconds: 55, rest: 15 },
  { slug: "basketball-squat-calf-raise", seconds: 60, rest: 15 },
  { slug: "glute-bridge", seconds: 55, rest: 15 },
  { slug: "standing-stretch", seconds: 60, rest: 0 },
];

const SPEED_30: Step[] = [
  { slug: "march-in-place", seconds: 60, rest: 10 },
  { slug: "basketball-athletic-stance", seconds: 65, rest: 20 },
  { slug: "first-step-drive", seconds: 65, rest: 20 },
  { slug: "staggered-start-steps", seconds: 60, rest: 20 },
  { slug: "lateral-first-step-push", seconds: 60, rest: 20 },
  { slug: "deceleration-stick", seconds: 70, rest: 20 },
  { slug: "jump-stop-balance", seconds: 60, rest: 20 },
  { slug: "brake-reaccelerate-cut", seconds: 65, rest: 20 },
  { slug: "defensive-slide", seconds: 65, rest: 20 },
  { slug: "closeout-footwork", seconds: 65, rest: 20 },
  { slug: "pivot-jab-step", seconds: 60, rest: 20 },
  { slug: "single-leg-balance-reach", seconds: 60, rest: 20 },
  { slug: "basketball-squat-calf-raise", seconds: 65, rest: 20 },
  { slug: "split-squat-drive", seconds: 65, rest: 20 },
  { slug: "basketball-lateral-lunge", seconds: 60, rest: 20 },
  { slug: "ankle-stiffness-bounce", seconds: 55, rest: 20 },
  { slug: "glute-bridge", seconds: 60, rest: 20 },
  { slug: "plank", seconds: 50, rest: 20 },
  { slug: "standing-stretch", seconds: 90, rest: 0 },
];

const SEQUENCES: Record<BasketballStyle, Record<DurationMinutes, Step[]>> = {
  basketball_fundamentals: { 15: FUNDAMENTALS_15, 20: FUNDAMENTALS_20, 30: FUNDAMENTALS_30 },
  basketball_speed: { 15: SPEED_15, 20: SPEED_20, 30: SPEED_30 },
};

function makeBasketballPlan(
  style: BasketballStyle,
  durationMinutes: DurationMinutes,
): WorkoutPlan {
  const steps = SEQUENCES[style][durationMinutes];
  const totalSeconds = steps.reduce((sum, step) => sum + step.seconds + (step.rest ?? 15), 0);
  return {
    id: `fallback-basketball-${style === "basketball_speed" ? "speed" : "fundamentals"}-${durationMinutes}`,
    goal: "basketball_workout",
    basketballStyle: style,
    durationMinutes,
    title:
      style === "basketball_speed"
        ? "Basketball workout — First Step & Braking"
        : "Basketball workout — Footwork & Strength",
    level: "beginner",
    equipment: "none",
    environment: "indoor_small_space",
    estimatedDurationMinutes: Math.max(5, Math.round(totalSeconds / 60)),
    rounds: 1,
    restBetweenExercisesSec: 15,
    schemaVersion: "v1",
    source: "fallback",
    focus: `${style}_home`,
    exercises: steps.map((step, index) => {
      const def = EXERCISES[step.slug];
      return {
        exerciseId: def.slug,
        order: index + 1,
        workType: "timed",
        workSeconds: step.seconds,
        restSeconds: step.rest ?? 15,
        name: def.name,
        bodyArea: def.bodyArea,
        visual: {
          type: "animation",
          src: `/media/exercises/${def.slug}.gif`,
          alt: `${def.name} animated demonstration`,
        },
        cues: def.cues,
        commonMistake: def.commonMistake,
        modifications: def.modifications,
        safetyNotes: def.safetyNotes,
      };
    }),
  };
}

export const fallbackBasketballFundamentals15 = makeBasketballPlan("basketball_fundamentals", 15);
export const fallbackBasketballFundamentals20 = makeBasketballPlan("basketball_fundamentals", 20);
export const fallbackBasketballFundamentals30 = makeBasketballPlan("basketball_fundamentals", 30);
export const fallbackBasketballSpeed15 = makeBasketballPlan("basketball_speed", 15);
export const fallbackBasketballSpeed20 = makeBasketballPlan("basketball_speed", 20);
export const fallbackBasketballSpeed30 = makeBasketballPlan("basketball_speed", 30);

export const BASKETBALL_FALLBACK_PLANS: WorkoutPlan[] = [
  fallbackBasketballFundamentals15,
  fallbackBasketballFundamentals20,
  fallbackBasketballFundamentals30,
  fallbackBasketballSpeed15,
  fallbackBasketballSpeed20,
  fallbackBasketballSpeed30,
];
