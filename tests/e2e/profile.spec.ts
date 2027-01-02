import { test, expect } from "@playwright/test";

// 1x1 PNG
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAAMBAQAY3YgkwAAAABJRU5ErkJggg==",
  "base64",
);

async function seedPlan(page: import("@playwright/test").Page) {
  await page.route("**/api/groq/**", (route) => route.abort());
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "15 min" }).click();
  await page.getByRole("button", { name: "Build My Plan" }).click();
  await page.getByTestId("level-filter").waitFor();
}

test("profile setup, auto BMI, profile photo, health report and BMI calculator", async ({ page }) => {
  await seedPlan(page);

  // Top-right profile icon opens the profile page.
  await expect(page.getByTestId("profile-avatar-button")).toBeVisible();
  await page.getByTestId("profile-avatar-button").click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByTestId("profile-nav")).toContainText("Profile");
  await expect(page.getByTestId("profile-nav")).toContainText("Health Report");
  await expect(page.getByTestId("profile-nav")).toContainText("BMI Calculator");

  await page.getByTestId("profile-name").fill("Alex");
  await page.getByTestId("profile-age").fill("32");
  await page.getByTestId("profile-weight").fill("70");
  await page.getByTestId("profile-height").fill("175");
  // BMI auto-calculates from inputs before saving.
  await expect(page.getByTestId("profile-bmi-value")).toHaveText("22.9");
  await expect(page.getByTestId("profile-bmi-category")).toHaveText("Healthy range");

  await page.getByTestId("profile-photo-input").setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: TINY_PNG });
  await expect(page.getByTestId("profile-avatar-image")).toBeVisible();
  await page.getByTestId("save-profile-button").click();
  await expect(page.getByRole("heading", { name: "Hi, Alex" })).toBeVisible();

  // Profile icon on Home now shows the uploaded photo.
  await page.goto("/home");
  await expect(page.getByTestId("profile-avatar-image")).toBeVisible();

  // Health report reflects saved name and BMI.
  await page.getByTestId("profile-avatar-button").click();
  await page.getByTestId("profile-nav").getByRole("link", { name: "Health Report" }).click();
  await expect(page).toHaveURL(/\/profile\/health-report$/);
  await expect(page.getByTestId("health-name")).toHaveText("Alex");
  await expect(page.getByTestId("health-bmi-value")).toHaveText("22.9");
  await expect(page.getByTestId("health-bmi-category")).toHaveText("Healthy range");

  // BMI calculator recalculates live and persists back to the profile.
  await page.getByTestId("profile-nav").getByRole("link", { name: "BMI Calculator" }).click();
  await expect(page).toHaveURL(/\/profile\/bmi-calculator$/);
  await expect(page.getByTestId("calculator-bmi-value")).toHaveText("22.9");
  await page.getByTestId("bmi-weight").fill("84");
  await expect(page.getByTestId("calculator-bmi-value")).toHaveText("27.4");
  await expect(page.getByTestId("calculator-bmi-category")).toHaveText("Overweight");
  await page.getByTestId("save-bmi-button").click();

  await page.goto("/profile");
  await expect(page.getByTestId("profile-bmi-value")).toHaveText("27.4");
  await expect(page.getByTestId("profile-avatar-image")).toBeVisible();
});
