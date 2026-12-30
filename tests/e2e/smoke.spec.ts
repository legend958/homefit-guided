import { test, expect, type Page } from "@playwright/test";

const mockPlanPayload = {
  title: "E2E Quick Circuit",
  estimatedDurationMinutes: 15,
  rounds: 1,
  restBetweenExercisesSec: 0,
  exercises: [
    { exerciseId: "ex-1", name: "March in place", bodyArea: "Full body", workType: "reps", reps: 8, restSeconds: 0, cues: ["Stay tall", "Breathe steadily"], commonMistake: "Slouching forward", modifications: ["Slow the march"] },
    { exerciseId: "ex-2", name: "Chairless squat", bodyArea: "Legs", workType: "reps", reps: 8, restSeconds: 0, cues: ["Feet shoulder width", "Keep chest up"], commonMistake: "Knees collapsing in", modifications: ["Half squats"] },
    { exerciseId: "ex-3", name: "Wall push up", bodyArea: "Chest", workType: "reps", reps: 8, restSeconds: 0, cues: ["Body straight", "Elbows slightly bent"], commonMistake: "Hips sagging", modifications: ["Step closer to wall"] },
  ],
};

async function mockGroq(page: Page) {
  await page.route("**/api/groq/**", async (route) => {
    const postData = route.request().postDataJSON() as { messages?: Array<{ content?: string }> } | null;
    const promptText = JSON.stringify(postData?.messages ?? []);
    const is15 = promptText.includes("15-minute");
    const body = {
      ...mockPlanPayload,
      estimatedDurationMinutes: is15 ? 15 : promptText.includes("30-minute") ? 30 : 20,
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
}

async function startWorkoutFromOnboarding(page: Page) {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "15 min" }).click();
  await page.getByRole("button", { name: "Build My Plan" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { name: /Ready to move/i })).toBeVisible();
  await expect(page.getByText("E2E Quick Circuit")).toBeVisible();
  await page.getByRole("button", { name: "Start Workout" }).click();
  await expect(page).toHaveURL(/\/workout\/.+/);
  await page.getByRole("button", { name: "Begin Session" }).click();
  await expect(page).toHaveURL(/\/workout\/.+\/session$/);
}

test.describe("MVP smoke flows", () => {
  test.beforeEach(async ({ page }) => {
    await mockGroq(page);
  });

  test("onboarding -> build plan -> start workout", async ({ page }) => {
    await startWorkoutFromOnboarding(page);
    await expect(page.getByText(/Exercise 1 of 3/)).toBeVisible();
    await expect(page.getByText("Form cues")).toBeVisible();
  });

  test("complete workout -> completion summary -> report updates", async ({ page }) => {
    await startWorkoutFromOnboarding(page);

    await page.getByRole("button", { name: "Mark exercise done" }).click();
    await expect(page.getByText(/Exercise 2 of 3/)).toBeVisible();
    await page.getByRole("button", { name: "Mark exercise done" }).click();
    await expect(page.getByText(/Exercise 3 of 3/)).toBeVisible();
    await page.getByRole("button", { name: "Mark exercise done" }).click();

    await expect(page).toHaveURL(/\/workout\/.+\/complete$/);
    await expect(page.getByRole("heading", { name: "Workout Complete!" })).toBeVisible();
    await expect(page.getByText("3 / 3")).toBeVisible();
    await expect(page.getByText("Session saved on this device.")).toBeVisible();

    const easyBtn = page.getByRole("button", { name: "Easy" });
    await easyBtn.click();
    await expect(easyBtn).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "View Weekly Report" }).click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.getByText("Recent workouts")).toBeVisible();
    await expect(page.getByText("Stamina", { exact: true }).first()).toBeVisible();

    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByText("1 of 7 days active")).toBeVisible();
  });

  test("refresh mid-session restores active session state safely", async ({ page }) => {
    await startWorkoutFromOnboarding(page);

    await page.getByRole("button", { name: "Mark exercise done" }).click();
    await expect(page.getByText(/Exercise 2 of 3/)).toBeVisible();
    await page.getByRole("button", { name: "Pause workout" }).click();
    await expect(page.getByRole("button", { name: "Resume workout" })).toBeVisible();

    await page.reload();

    await expect(page).toHaveURL(/\/workout\/.+\/session$/);
    await expect(page.getByText(/Exercise 2 of 3/)).toBeVisible();
    const resumeBtn = page.getByRole("button", { name: "Resume workout" });
    await expect(resumeBtn).toBeVisible();
    await resumeBtn.click();
    await expect(page.getByRole("button", { name: "Pause workout" })).toBeVisible();
  });
});
