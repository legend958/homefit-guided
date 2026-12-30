import { test, expect, type Page } from "@playwright/test";

const basketballGroqPlan = {
  title: "Basketball workout — Groq check",
  estimatedDurationMinutes: 15,
  rounds: 1,
  restBetweenExercisesSec: 15,
  exercises: [
    { exerciseId: "ex-1", name: "Defensive Lateral Slide", bodyArea: "Lower body", workType: "timed", workSeconds: 30, restSeconds: 15, cues: ["Stay low", "Push off the outside foot"], commonMistake: "Crossing feet", modifications: ["Smaller steps"] },
    { exerciseId: "ex-2", name: "Basketball Squat to Calf Raise", bodyArea: "Legs", workType: "timed", workSeconds: 30, restSeconds: 15, cues: ["Sit hips back", "Drive through whole foot"], commonMistake: "Knees cave in", modifications: ["Partial squat"] },
    { exerciseId: "ex-3", name: "First Step Drive", bodyArea: "Full body", workType: "timed", workSeconds: 30, restSeconds: 15, cues: ["Load low", "Push the floor away"], commonMistake: "Standing up first", modifications: ["Short step"] },
    { exerciseId: "ex-4", name: "Deceleration and Stick", bodyArea: "Legs", workType: "timed", workSeconds: 30, restSeconds: 15, cues: ["Brake with soft knees", "Hold balanced"], commonMistake: "Stiff legs", modifications: ["Shorter approach"] },
  ],
};

async function assertRealGifs(page: Page) {
  const gifs = page.locator("img[data-exercise-gif]");
  await expect(gifs.first()).toBeVisible();
  const count = await gifs.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const src = await gifs.nth(i).getAttribute("src");
    expect(src).toMatch(/^\/media\/exercises\/.+\.gif$/);
    expect(src).not.toContain("placeholder");
    const ok = await gifs.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
    expect(ok, `GIF ${src} failed to load`).toBe(true);
  }
}

test("basketball goal, both style options, Groq plan, vector + GIF across pages", async ({ page }) => {
  await page.route("**/api/groq/**", async (route) => {
    const body = {
      ...basketballGroqPlan,
      exercises: basketballGroqPlan.exercises.map((ex) => ({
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
  const goalGroup = page.getByRole("radiogroup", { name: "Primary goal" });
  await goalGroup.getByRole("button", { name: "Basketball workout" }).click();

  const styleGroup = page.getByRole("radiogroup", { name: "Basketball workout style" });
  const styleOptions = styleGroup.locator("button");
  expect(await styleOptions.count()).toBe(2);
  expect((await styleOptions.nth(0).textContent())?.trim()).toBe("Basketball workout");
  expect((await styleOptions.nth(1).textContent())?.trim()).toBe("Basketball workout");
  expect(await styleOptions.nth(0).getAttribute("aria-pressed")).toBe("true");

  await styleOptions.nth(1).click();
  expect(await styleOptions.nth(1).getAttribute("aria-pressed")).toBe("true");
  await page.getByRole("button", { name: "Build My Plan" }).click();

  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText("Basketball workout — Groq check")).toBeVisible();
  await assertRealGifs(page);
  await expect(page.getByRole("button", { name: /Basketball workout/ }).first()).toBeVisible();

  await page.getByRole("button", { name: "Start Workout" }).click();
  await expect(page).toHaveURL(/\/workout\/.+/);
  const hero = page.getByTestId("exercise-animation");
  await expect(hero).toBeVisible();
  expect(await hero.getAttribute("data-slug")).not.toContain("placeholder");
  await expect(page.getByTestId("exercise-vector-svg")).toBeVisible();
  await page.getByRole("button", { name: "GIF" }).click();
  await expect(page.getByTestId("exercise-gif-img")).toBeVisible();
  const gifOk = await page.getByTestId("exercise-gif-img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(gifOk).toBe(true);
  await assertRealGifs(page);

  await page.getByRole("button", { name: "Begin Session" }).click();
  await expect(page).toHaveURL(/\/workout\/.+\/session$/);
  const sessionVector = page.getByTestId("exercise-vector-svg");
  await expect(sessionVector).toBeVisible();
  await page.getByRole("button", { name: "Pause exercise animation" }).click();
  const beforePause = await sessionVector.locator("g").innerHTML();
  await page.waitForTimeout(250);
  const afterPause = await sessionVector.locator("g").innerHTML();
  expect(afterPause).toBe(beforePause);
  await page.getByRole("button", { name: "GIF" }).click();
  const sessionGif = page.getByTestId("exercise-gif-img");
  await expect(sessionGif).toBeVisible();
  const sessionGifOk = await sessionGif.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(sessionGifOk).toBe(true);

  await page.getByRole("button", { name: "Mark exercise done" }).click();
  await expect(page.getByText(/Rest/i).first()).toBeVisible();
  await expect(page.getByText(/Next up preview/i)).toBeVisible();
  const nextPreview = page.getByTestId("exercise-animation");
  expect(await nextPreview.getAttribute("data-slug")).toBe("basketball-squat-calf-raise");
  await nextPreview.getByRole("button", { name: "GIF" }).click();
  const restGif = nextPreview.getByTestId("exercise-gif-img");
  await expect(restGif).toBeVisible();
  expect(await restGif.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
});

test("basketball offline fallback uses distinct style plans with real art", async ({ page }) => {
  await page.route("**/api/groq/**", (route) => route.abort());
  await page.goto("/onboarding");
  await page.getByRole("radiogroup", { name: "Primary goal" }).getByRole("button", { name: "Basketball workout" }).click();
  await page.getByRole("button", { name: "Build My Plan" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText(/Basketball workout — Footwork & Strength/)).toBeVisible();
  await expect(page.getByText(/Could not reach the workout generator/)).toBeVisible();
  await assertRealGifs(page);
  const firstSlugs = await page.locator("img[data-exercise-gif]").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("data-exercise-gif")));
  expect(firstSlugs).toContain("basketball-athletic-stance");

  await page.goto("/onboarding");
  await page.getByRole("radiogroup", { name: "Primary goal" }).getByRole("button", { name: "Basketball workout" }).click();
  const styleOptions = page.getByRole("radiogroup", { name: "Basketball workout style" }).locator("button");
  await styleOptions.nth(1).click();
  await page.getByRole("button", { name: "Build My Plan" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText(/Basketball workout — First Step & Braking/)).toBeVisible();
  await assertRealGifs(page);
  const secondSlugs = await page.locator("img[data-exercise-gif]").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("data-exercise-gif")));
  expect(secondSlugs).toContain("first-step-drive");
  expect(secondSlugs).not.toEqual(firstSlugs);
});
