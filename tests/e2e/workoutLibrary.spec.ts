import { test, expect, type Page } from "@playwright/test";

const mockPlanPayload = {
  title: "E2E Quick Circuit",
  estimatedDurationMinutes: 15,
  rounds: 1,
  restBetweenExercisesSec: 0,
  exercises: [
    { exerciseId: "ex-1", name: "March in place", bodyArea: "Full body", workType: "reps", reps: 8, restSeconds: 0, cues: ["Stay tall"], commonMistake: "Slouching", modifications: ["Slow down"] },
    { exerciseId: "ex-2", name: "Chairless squat", bodyArea: "Legs", workType: "reps", reps: 8, restSeconds: 0, cues: ["Chest up"], commonMistake: "Knees in", modifications: ["Half squats"] },
    { exerciseId: "ex-3", name: "Wall push up", bodyArea: "Chest", workType: "reps", reps: 8, restSeconds: 0, cues: ["Body straight"], commonMistake: "Hips sag", modifications: ["Step closer"] },
  ],
};

async function startGeneratedSession(page: Page) {
  await page.route("**/api/groq/**", async (route) => {
    const body = {
      ...mockPlanPayload,
      exercises: mockPlanPayload.exercises.map((ex) => ({
        ...ex,
        visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: `${ex.name} illustration` },
      })),
    };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ choices: [{ message: { role: "assistant", content: JSON.stringify(body) } }] }),
    });
  });
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "15 min" }).click();
  await page.getByRole("button", { name: "Build My Plan" }).click();
  await page.getByRole("button", { name: "Start Workout" }).click();
  await page.getByRole("button", { name: "Begin Session" }).click();
  await expect(page).toHaveURL(/\/workout\/.+\/session$/);
}

test("active player loads ./master_exercises.json, filters by category/level, and renders vector_gifs", async ({ page }) => {
  await startGeneratedSession(page);
  await expect(page.getByTestId("exercise-animation")).toBeVisible();

  const master = await (await page.request.get("/workout_complete_vector_library_93/master_exercises.json")).json();
  const category: string = master.categories.find((c: string) => c.includes("Footwork"));
  const level: string = Object.keys(master.difficulty_tiers)[0];
  const expected = master.exercises.find(
    (ex: { category: string; level: string }) => ex.category === category && ex.level === level,
  );

  await page.getByTestId("library-mode-toggle").click();
  // New users start on Easy; the All pill shows the full 93-exercise library.
  await expect(page.getByTestId("library-count")).toContainText(
    `${master.exercises.filter((ex: { level: string }) => ex.level === level).length} exercises`,
  );
  await page.getByTestId("level-filter").getByRole("button", { name: "All" }).click();
  await expect(page.getByTestId("library-count")).toContainText(`${master.exercises.length} exercises`);

  // Main demo + form reference both use the JSON gif_path from vector_gifs/.
  const mainGif = page.getByTestId("active-workout-gif");
  await expect(mainGif).toBeVisible();
  await expect(mainGif).toHaveAttribute("src", new RegExp(`/vector_gifs/${master.exercises[0].id}\\.gif$`));
  await expect.poll(() => mainGif.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.getByTestId("library-form-gif")).toHaveAttribute("src", await mainGif.getAttribute("src"));
  await expect(page.getByTestId("library-exercise-gif")).toHaveCount(master.exercises.length);

  await page.getByLabel("Category").selectOption(category);
  await page.getByTestId("level-filter").getByRole("button", { name: "Easy (Beginner)" }).click();
  const filtered = master.exercises.filter(
    (ex: { category: string; level: string }) => ex.category === category && ex.level === level,
  );
  await expect(page.getByTestId("library-count")).toContainText(`${filtered.length} exercises`);
  await expect(page.getByTestId("library-exercise-gif")).toHaveCount(filtered.length);
  await expect(page.getByTestId("active-workout-gif")).toHaveAttribute("src", new RegExp(`/vector_gifs/${expected.id}\\.gif$`));
  await expect.poll(() => page.getByTestId("active-workout-gif").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  // Switching back restores the generated plan demo.
  await page.getByTestId("library-mode-toggle").click();
  await expect(page.getByTestId("exercise-animation")).toBeVisible();
});

test("home level pills, smart warm up/main/cool down session, GIF mirror and rest_sec", async ({ page }) => {
  await startGeneratedSession(page);
  const master = await (await page.request.get("/workout_complete_vector_library_93/master_exercises.json")).json();

  await page.goto("/home");
  const pills = page.getByTestId("level-filter");
  await expect(pills.getByRole("button", { name: "Easy (Beginner)" })).toHaveAttribute("aria-pressed", "true");
  await expect(pills.getByRole("button", { name: "All" })).toBeVisible();
  await expect(pills.getByRole("button", { name: "Difficult (Expert)" })).toBeVisible();
  await pills.getByRole("button", { name: "Moderate (Intermediate)" }).click();
  expect(await page.evaluate(() => localStorage.getItem("workout_selected_level"))).toBe("Moderate");

  // Starting a category builds 2 Warm Up + 6 Main + 2 Cool Down.
  await page.getByRole("button", { name: /Strength/ }).first().click();
  await expect(page).toHaveURL(/\/workout\/library-\d+\/session$/);
  await expect(page.getByTestId("library-count")).toContainText("10 exercises");
  await expect(page.getByTestId("library-exercise-gif")).toHaveCount(10);

  const warmUp = master.exercises.find((e: { category: string; level: string }) => e.category === "Warm Up" && e.level === "Moderate");
  const mainGif = page.getByTestId("active-workout-gif");
  await expect(mainGif).toHaveAttribute("src", new RegExp(`/vector_gifs/${warmUp.id}\\.gif$`));
  await expect(mainGif).toHaveAttribute("alt", warmUp.name);
  await expect(page.getByTestId("mark-done-checkbox")).toBeVisible();
  await expect(page.getByText(warmUp.form_cue).first()).toBeVisible();

  // rest_sec drives the Rest Break countdown.
  await page.getByTestId("mark-done-checkbox").click();
  await expect(page.getByText("Rest break")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Rest 00:/ })).toBeVisible();

  // Skip Warm Up / Cool Down toggles trim the assembled session.
  await page.goto("/home");
  await page.getByTestId("skip-warm-up").click();
  await page.getByTestId("skip-cool-down").click();
  await page.getByRole("button", { name: /Strength/ }).first().click();
  await expect(page.getByTestId("library-count")).toContainText("6 exercises");
});
