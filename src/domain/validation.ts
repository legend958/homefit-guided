export type PlanValidationIssue = {
  path: string;
  message: string;
};

export type PlanValidationResult =
  | { ok: true; issues: [] }
  | { ok: false; issues: PlanValidationIssue[] };

const GOALS = ["fat_loss", "strength", "stamina", "endurance", "martial_arts_basics", "basketball_workout"] as const;
const DURATIONS = [15, 20, 30] as const;
const STYLES = ["boxing", "muay_thai"] as const;
const BASKETBALL_STYLES = ["basketball_fundamentals", "basketball_speed"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function push(issues: PlanValidationIssue[], path: string, message: string) {
  issues.push({ path, message });
}

export function validateWorkoutPlan(input: unknown): PlanValidationResult {
  const issues: PlanValidationIssue[] = [];
  if (!isRecord(input)) {
    return { ok: false, issues: [{ path: "$", message: "Plan must be a JSON object." }] };
  }

  const plan = input;
  if (!isNonEmptyString(plan.id)) push(issues, "$.id", "id is required.");
  if (!GOALS.includes(plan.goal as (typeof GOALS)[number])) push(issues, "$.goal", "goal must be one of fat_loss|strength|stamina|endurance|martial_arts_basics|basketball_workout.");
  if (!DURATIONS.includes(plan.durationMinutes as (typeof DURATIONS)[number])) {
    push(issues, "$.durationMinutes", "durationMinutes must be 15, 20, or 30.");
  }
  if (!isNonEmptyString(plan.title)) push(issues, "$.title", "title is required.");
  if (plan.level !== "beginner") push(issues, "$.level", "level must be 'beginner' for MVP.");
  if (plan.equipment !== "none") push(issues, "$.equipment", "equipment must be 'none'.");
  if (plan.environment !== "indoor_small_space") {
    push(issues, "$.environment", "environment must be 'indoor_small_space'.");
  }
  if (plan.goal === "martial_arts_basics") {
    if (!STYLES.includes(plan.martialArtsStyle as (typeof STYLES)[number])) {
      push(issues, "$.martialArtsStyle", "martialArtsStyle must be 'boxing' or 'muay_thai' for martial arts plans.");
    }
  } else if (plan.martialArtsStyle !== undefined && !STYLES.includes(plan.martialArtsStyle as (typeof STYLES)[number])) {
    push(issues, "$.martialArtsStyle", "martialArtsStyle must be 'boxing' or 'muay_thai' when provided.");
  }
  if (plan.goal === "basketball_workout") {
    if (!BASKETBALL_STYLES.includes(plan.basketballStyle as (typeof BASKETBALL_STYLES)[number])) {
      push(issues, "$.basketballStyle", "basketballStyle must be 'basketball_fundamentals' or 'basketball_speed' for basketball plans.");
    }
  } else if (plan.basketballStyle !== undefined && !BASKETBALL_STYLES.includes(plan.basketballStyle as (typeof BASKETBALL_STYLES)[number])) {
    push(issues, "$.basketballStyle", "basketballStyle must be 'basketball_fundamentals' or 'basketball_speed' when provided.");
  }
  if (typeof plan.estimatedDurationMinutes !== "number" || plan.estimatedDurationMinutes < 5 || plan.estimatedDurationMinutes > 45) {
    push(issues, "$.estimatedDurationMinutes", "estimatedDurationMinutes must be a number between 5 and 45.");
  }
  if (typeof plan.rounds !== "number" || plan.rounds < 1 || plan.rounds > 6) {
    push(issues, "$.rounds", "rounds must be a number between 1 and 6.");
  }
  if (typeof plan.restBetweenExercisesSec !== "number" || plan.restBetweenExercisesSec < 0 || plan.restBetweenExercisesSec > 120) {
    push(issues, "$.restBetweenExercisesSec", "restBetweenExercisesSec must be 0-120.");
  }
  if (!isNonEmptyString(plan.schemaVersion)) push(issues, "$.schemaVersion", "schemaVersion is required.");

  if (!Array.isArray(plan.exercises)) {
    push(issues, "$.exercises", "exercises must be an array.");
  } else {
    if (plan.exercises.length < 3) {
      push(issues, "$.exercises", "exercises must contain at least 3 items.");
    }
    const seenOrders = new Set<number>();
    plan.exercises.forEach((ex, i) => {
      const p = `$.exercises[${i}]`;
      if (!isRecord(ex)) {
        push(issues, p, "exercise must be an object.");
        return;
      }
      if (!isNonEmptyString(ex.exerciseId)) push(issues, `${p}.exerciseId`, "exerciseId is required.");
      if (typeof ex.order !== "number" || !Number.isInteger(ex.order) || ex.order < 1) {
        push(issues, `${p}.order`, "order must be a positive integer.");
      } else if (seenOrders.has(ex.order)) {
        push(issues, `${p}.order`, "order must be unique.");
      } else {
        seenOrders.add(ex.order);
      }
      if (ex.workType !== "timed" && ex.workType !== "reps") {
        push(issues, `${p}.workType`, "workType must be 'timed' or 'reps'.");
      }
      if (ex.workType === "timed") {
        if (typeof ex.workSeconds !== "number" || ex.workSeconds < 10 || ex.workSeconds > 120) {
          push(issues, `${p}.workSeconds`, "timed exercises require workSeconds between 10 and 120.");
        }
      }
      if (ex.workType === "reps") {
        if (typeof ex.reps !== "number" || ex.reps < 4 || ex.reps > 60) {
          push(issues, `${p}.reps`, "reps exercises require reps between 4 and 60.");
        }
      }
      if (typeof ex.restSeconds !== "number" || ex.restSeconds < 0 || ex.restSeconds > 90) {
        push(issues, `${p}.restSeconds`, "restSeconds must be 0-90.");
      }
      if (!isNonEmptyString(ex.name)) push(issues, `${p}.name`, "name is required.");
      if (!isNonEmptyString(ex.bodyArea)) push(issues, `${p}.bodyArea`, "bodyArea is required.");

      if (!isRecord(ex.visual) || !isNonEmptyString(ex.visual.type) || !isNonEmptyString(ex.visual.src) || !isNonEmptyString(ex.visual.alt)) {
        push(issues, `${p}.visual`, "visual must include type, src, and alt.");
      } else if (!["illustration", "animation", "image"].includes(String(ex.visual.type))) {
        push(issues, `${p}.visual.type`, "visual.type must be illustration|animation|image.");
      }

      if (!Array.isArray(ex.cues) || ex.cues.filter(isNonEmptyString).length < 2) {
        push(issues, `${p}.cues`, "at least 2 non-empty cues are required.");
      }
      if (!isNonEmptyString(ex.commonMistake)) {
        push(issues, `${p}.commonMistake`, "commonMistake is required.");
      }
      if (!Array.isArray(ex.modifications) || ex.modifications.filter(isNonEmptyString).length < 1) {
        push(issues, `${p}.modifications`, "at least 1 modification is required.");
      }
      if (ex.safetyNotes !== undefined) {
        if (!Array.isArray(ex.safetyNotes) || ex.safetyNotes.some((n) => !isNonEmptyString(n))) {
          push(issues, `${p}.safetyNotes`, "safetyNotes must be an array of non-empty strings when provided.");
        }
      }

      // Basic content-safety checks for MVP constraints.
      const textBlob = [ex.name, ex.bodyArea, ...(Array.isArray(ex.cues) ? ex.cues.filter(isNonEmptyString) : []), String(ex.commonMistake || ""), ...(Array.isArray(ex.modifications) ? ex.modifications.filter(isNonEmptyString) : [])]
        .join(" ")
        .toLowerCase();
      const banned = ["dumbbell", "barbell", "kettlebell", "band", "pull-up bar", "treadmill", "bike", "jump rope", "run ", "running", "jog", "sparring", "partner", "punching bag", "heavy bag", "speed bag"];
      const hit = banned.find((b) => textBlob.includes(b));
      if (hit) push(issues, `${p}`, `contains equipment/outdoor/contact term not allowed for MVP (${hit.trim()}).`);
    });
  }

  // Cross-field checks
  if (typeof plan.durationMinutes === "number" && typeof plan.estimatedDurationMinutes === "number") {
    if (Math.abs(plan.estimatedDurationMinutes - plan.durationMinutes) > 5) {
      push(issues, "$.estimatedDurationMinutes", "estimatedDurationMinutes should be within 5 minutes of durationMinutes.");
    }
  }

  return issues.length === 0 ? { ok: true, issues: [] } : { ok: false, issues };
}

export function assertValidWorkoutPlan(input: unknown) {
  const result = validateWorkoutPlan(input);
  if (!result.ok) {
    const msg = result.issues.map((i) => `${i.path}: ${i.message}`).join("; ");
    throw new Error(`Invalid workout plan: ${msg}`);
  }
  return input;
}
