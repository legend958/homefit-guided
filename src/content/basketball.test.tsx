import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BASKETBALL_STYLES, GOALS, PLAN_SCHEMA_VERSION, type BasketballStyle, type DurationMinutes } from "@/domain/types";
import { validateWorkoutPlan } from "@/domain/validation";
import { getFallbackPlan, validateFallbackPlans } from "@/content/index";
import { BASKETBALL_FALLBACK_PLANS } from "@/content/fallbackPlans/basketball";
import { enrichPlanVisuals, resolveExerciseMedia } from "@/content/exerciseMedia";
import { ALL_MOTIONS, resolveMotionSlug } from "@/content/exerciseMedia/catalog.mjs";
import { buildPlanCacheKey } from "@/services/storage/planCacheStorage";
import { getUserPreferences, saveUserPreferences } from "@/services/storage/preferencesStorage";
import { buildWorkoutPrompt, generateWorkoutPlanWithGroq } from "@/services/llm/groqClient";
import { basketballStyleLabel, goalDisplayLabel, goalLabel } from "@/utils/labels";
import { OnboardingPage } from "@/pages/OnboardingPage";

const BASKETBALL_SLUGS = new Set(
  ALL_MOTIONS.map((m: { slug: string }) => m.slug).filter((s: string) =>
    [
      "basketball-athletic-stance",
      "defensive-slide",
      "closeout-footwork",
      "pivot-jab-step",
      "single-leg-balance-reach",
      "drop-step-turn",
      "basketball-squat-calf-raise",
      "split-squat-drive",
      "basketball-lateral-lunge",
      "ankle-stiffness-bounce",
      "first-step-drive",
      "staggered-start-steps",
      "lateral-first-step-push",
      "deceleration-stick",
      "jump-stop-balance",
      "brake-reaccelerate-cut",
    ].includes(s),
  ),
);

const CATEGORY_MARKERS = {
  footworkBalance: ["stance", "slide", "closeout", "pivot", "balance", "drop step"],
  strength: ["squat", "lunge", "bridge", "plank", "push-up", "bounce"],
  acceleration: ["first step", "staggered start"],
  deceleration: ["deceleration", "jump stop", "brake"],
};

function hasCategory(exerciseNames: string[], markers: string[]) {
  return exerciseNames.some((name) => markers.some((marker) => name.toLowerCase().includes(marker)));
}

describe("Basketball goal and styles", () => {
  it("uses 'Basketball workout' verbatim for the goal and both style labels", () => {
    expect(GOALS.find((g) => g.value === "basketball_workout")?.label).toBe("Basketball workout");
    expect(goalLabel("basketball_workout")).toBe("Basketball workout");
    expect(goalDisplayLabel("basketball_workout")).toBe("Basketball workout");
    expect(BASKETBALL_STYLES).toHaveLength(2);
    expect(BASKETBALL_STYLES[0].value).not.toBe(BASKETBALL_STYLES[1].value);
    for (const style of BASKETBALL_STYLES) {
      expect(style.label).toBe("Basketball workout");
      expect(basketballStyleLabel(style.value)).toBe("Basketball workout");
    }
  });

  it("renders the Basketball workout goal and two-option style sub-selector", async () => {
    window.localStorage.clear();
    render(
      <MemoryRouter initialEntries={["/onboarding"]}>
        <OnboardingPage />
      </MemoryRouter>,
    );

    const goalGroup = screen.getByRole("radiogroup", { name: "Primary goal" });
    const goalButton = Array.from(goalGroup.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Basketball workout",
    )!;
    fireEvent.click(goalButton);
    expect(goalButton).toHaveAttribute("aria-pressed", "true");

    const styleGroup = screen.getByRole("radiogroup", { name: "Basketball workout style" });
    const options = styleGroup.querySelectorAll("button");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("Basketball workout");
    expect(options[1]).toHaveTextContent("Basketball workout");
    expect(options[0]).toHaveAttribute("aria-pressed", "true");
    expect(options[1]).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(options[1]);
    expect(options[0]).toHaveAttribute("aria-pressed", "false");
    expect(options[1]).toHaveAttribute("aria-pressed", "true");
    cleanup();
  });
});

describe("Basketball fallback plans", () => {
  it("registers 16 basketball-specific motions with generated GIF and SMIL SVG assets", () => {
    expect(BASKETBALL_SLUGS.size).toBe(16);
    for (const slug of BASKETBALL_SLUGS) {
      const media = resolveExerciseMedia({ exerciseId: slug });
      expect(media.slug).toBe(slug);
      expect(media.gifSrc).toBe(`/media/exercises/${slug}.gif`);
      expect(media.svgSrc).toBe(`/media/exercises/${slug}.svg`);
    }
  });

  it("all basketball fallback plans validate and include all four categories", () => {
    expect(validateFallbackPlans().errors).toEqual([]);
    expect(BASKETBALL_FALLBACK_PLANS).toHaveLength(6);
    for (const style of BASKETBALL_STYLES) {
      for (const minutes of [15, 20, 30] as DurationMinutes[]) {
        const plan = getFallbackPlan("basketball_workout", minutes, undefined, style.value);
        expect(plan).toBeDefined();
        expect(validateWorkoutPlan(plan!).ok, JSON.stringify(validateWorkoutPlan(plan!).issues)).toBe(true);
        expect(plan!.goal).toBe("basketball_workout");
        expect(plan!.basketballStyle).toBe(style.value);
        expect(plan!.equipment).toBe("none");
        expect(plan!.environment).toBe("indoor_small_space");
        expect(Math.abs(plan!.estimatedDurationMinutes - minutes)).toBeLessThanOrEqual(5);

        const names = plan!.exercises.map((ex) => ex.name);
        expect(hasCategory(names, CATEGORY_MARKERS.footworkBalance)).toBe(true);
        expect(hasCategory(names, CATEGORY_MARKERS.strength)).toBe(true);
        expect(hasCategory(names, CATEGORY_MARKERS.acceleration)).toBe(true);
        expect(hasCategory(names, CATEGORY_MARKERS.deceleration)).toBe(true);

        for (const ex of plan!.exercises) {
          expect(ex.visual.src).toMatch(/^\/media\/exercises\/.+\.gif$/);
          expect(ex.visual.src).not.toContain("placeholder");
          expect(resolveMotionSlug({ exerciseId: ex.exerciseId, name: ex.name, goal: "basketball_workout" })).toBe(
            ex.exerciseId,
          );
        }
      }
    }
  });

  it("separates basketball styles in cache keys and today's plan lookup", () => {
    const key = (style?: BasketballStyle) =>
      buildPlanCacheKey({
        goal: "basketball_workout",
        durationMinutes: 20,
        noEquipment: true,
        smallSpace: true,
        schemaVersion: PLAN_SCHEMA_VERSION,
        basketballStyle: style,
      });
    expect(key("basketball_fundamentals")).not.toBe(key("basketball_speed"));
    expect(key("basketball_fundamentals")).not.toBe(
      buildPlanCacheKey({
        goal: "martial_arts_basics",
        durationMinutes: 20,
        noEquipment: true,
        smallSpace: true,
        schemaVersion: PLAN_SCHEMA_VERSION,
        martialArtsStyle: "boxing",
      }),
    );
  });

  it("persists basketballStyle in user preferences", async () => {
    window.localStorage.clear();
    await saveUserPreferences({ goal: "basketball_workout", durationMinutes: 20, basketballStyle: "basketball_speed" });
    const prefs = await getUserPreferences();
    expect(prefs?.goal).toBe("basketball_workout");
    expect(prefs?.basketballStyle).toBe("basketball_speed");
  });
});

describe("Basketball generation and visuals", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("includes all four categories and safety wording in basketball prompts", () => {
    for (const style of BASKETBALL_STYLES) {
      const prompt = buildWorkoutPrompt({
        goal: "basketball_workout",
        durationMinutes: 20,
        noEquipment: true,
        smallSpace: true,
        basketballStyle: style.value,
      });
      expect(prompt).toContain("Basketball workout");
      expect(prompt).toContain("footwork & balance");
      expect(prompt).toContain("strength");
      expect(prompt).toContain("Acceleration (first step)");
      expect(prompt).toContain("Deceleration (braking & re-acceleration)");
      expect(prompt).toContain("no equipment");
    }
  });

  it("normalizes Groq basketball responses with real animated visuals", async () => {
    const raw = {
      title: "Basketball workout",
      estimatedDurationMinutes: 20,
      rounds: 1,
      restBetweenExercisesSec: 15,
      exercises: [
        {
          exerciseId: "ex-1",
          name: "Defensive Lateral Slide",
          workType: "timed",
          workSeconds: 45,
          restSeconds: 15,
          bodyArea: "Lower body",
          cues: ["Stay low with soft knees.", "Push off the outside foot."],
          commonMistake: "Crossing feet.",
          modifications: ["Take smaller steps."],
        },
        {
          exerciseId: "ex-2",
          name: "First Step Drive",
          workType: "timed",
          workSeconds: 35,
          restSeconds: 15,
          bodyArea: "Full body",
          cues: ["Lean from the ankles.", "Push the floor away."],
          commonMistake: "Standing up too early.",
          modifications: ["Use a shorter step."],
        },
        {
          exerciseId: "ex-3",
          name: "Deceleration and Stick",
          workType: "timed",
          workSeconds: 40,
          restSeconds: 15,
          bodyArea: "Legs",
          cues: ["Plant the braking foot ahead.", "Sit back into soft knees."],
          commonMistake: "Stopping with stiff legs.",
          modifications: ["Reduce the approach."],
        },
      ],
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(raw) } }] }),
    } as Response);

    const plan = await generateWorkoutPlanWithGroq({
      goal: "basketball_workout",
      durationMinutes: 20,
      noEquipment: true,
      smallSpace: true,
      basketballStyle: "basketball_speed",
    });

    expect(plan.goal).toBe("basketball_workout");
    expect(plan.basketballStyle).toBe("basketball_speed");
    expect(plan.exercises.map((ex) => ex.visual.src)).toEqual([
      "/media/exercises/defensive-slide.gif",
      "/media/exercises/first-step-drive.gif",
      "/media/exercises/deceleration-stick.gif",
    ]);
  });

  it("enriches cached/legacy basketball exercise visuals with real basketball motions", () => {
    const plan = {
      ...BASKETBALL_FALLBACK_PLANS[0],
      exercises: BASKETBALL_FALLBACK_PLANS[0].exercises.map((ex) => ({
        ...ex,
        visual: { type: "illustration" as const, src: "/media/exercises/placeholder.svg", alt: "placeholder" },
      })),
    };
    const enriched = enrichPlanVisuals(plan);
    for (const ex of enriched.exercises) {
      expect(ex.visual.src).not.toContain("placeholder");
      expect(ex.visual.src).toMatch(/^\/media\/exercises\/.+\.gif$/);
    }
    expect(enriched.exercises[0].visual.src).toBe("/media/exercises/march-in-place.gif");
    expect(enriched.exercises[1].visual.src).toBe("/media/exercises/basketball-athletic-stance.gif");
  });
});
