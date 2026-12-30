import { test, expect } from "@playwright/test";

test("personalized exercises, completion rings, body chart, goals, recommendations and streak", async ({ page }) => {
  const master = await (await page.request.get("/workout_complete_vector_library_93/master_exercises.json")).json();
  const first = master.exercises[0] as { id: string; name: string; category: string; level: string; gif_path: string };
  const second = master.exercises[1] as { id: string; name: string };

  await page.route("**/api/groq/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        choices: [{
          message: {
            role: "assistant",
            content: JSON.stringify({
              title: "Coach Pick",
              rationale: "A quick session built from your library.",
              exerciseIds: [first.id, second.id],
            }),
          },
        }],
      }),
    });
  });

  await page.goto("/personalized");
  await expect(page).toHaveURL(/\/personalized$/);

  await expect(page.getByTestId("streak-card")).toBeVisible();
  await expect(page.getByTestId("category-ring")).toHaveCount(master.categories.length);
  await expect(page.getByTestId("body-chart")).toBeVisible();
  await expect(page.getByTestId("body-zone")).toHaveCount(5);

  // Personalizing an exercise lights up its category circle and body chart.
  const categoryRing = page.getByTestId("category-ring").filter({ hasText: first.category }).locator("[data-percent]");
  await expect(categoryRing).toHaveAttribute("data-percent", "0");
  await page.getByTestId("library-exercise-row").filter({ hasText: first.name }).getByTestId("toggle-personalized").click();
  await expect(page.getByTestId("personalized-exercise").filter({ hasText: first.name })).toBeVisible();
  const catPercent = Number(await categoryRing.getAttribute("data-percent"));
  expect(catPercent).toBeGreaterThan(0);
  const activeZones = await page.locator('[data-testid="body-chart"] [data-percent]').evaluateAll(
    (els) => els.filter((el) => Number(el.getAttribute("data-percent")) > 0).length,
  );
  expect(activeZones).toBeGreaterThan(0);

  // Set a goal.
  await page.getByTestId("goal-title-input").fill("Workout 3 days");
  await page.getByTestId("goal-target-input").fill("3");
  await page.getByTestId("add-goal-button").click();
  await expect(page.getByTestId("goal-item").filter({ hasText: "Workout 3 days" })).toBeVisible();

  // Open-ended LLM recommendation referencing the library.
  await page.getByTestId("recommendation-input").fill("I want a quick footwork session");
  await page.getByTestId("recommend-button").click();
  await expect(page.getByTestId("recommendation-result")).toContainText("Coach Pick");
  await expect(page.getByTestId("recommendation-result").locator("img")).toHaveCount(2);

  // Start recommended workout in the Active Workout Player and mark exercise done.
  await page.getByTestId("recommendation-result").getByRole("button", { name: "Start Recommended Workout" }).click();
  await expect(page).toHaveURL(/\/workout\/library-\d+\/session$/);
  const mainGif = page.getByTestId("active-workout-gif");
  await expect(mainGif).toBeVisible();
  await expect(mainGif).toHaveAttribute("src", new RegExp(`/vector_gifs/${first.id}\\.gif$`));
  await page.getByRole("button", { name: "Mark exercise done" }).click();

  await page.goto("/personalized");
  await expect(page.getByTestId("streak-days")).toContainText("1 day");
  await expect(page.getByTestId("personalized-exercise").filter({ hasText: first.name }).getByTestId("exercise-ring")).toHaveAttribute("data-percent", "100");

  // The streak is consistent on the Reports page too.
  await page.goto("/reports");
  await expect(page.getByTestId("reports-streak")).toHaveText("1");
});
