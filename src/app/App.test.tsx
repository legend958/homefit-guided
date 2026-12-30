import { beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "@/app/App";
import { saveUserPreferences } from "@/services/storage/preferencesStorage";

describe("App routing", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders onboarding by default", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: /set up your daily plan/i }, { timeout: 3000 })).toBeInTheDocument();
  });

  it("renders home route for returning users with saved preferences", async () => {
    await saveUserPreferences({ goal: "stamina", durationMinutes: 20 });
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: /ready to move/i }, { timeout: 3000 })).toBeInTheDocument();
  });
});

