import { NavLink } from "react-router-dom";

const SECTIONS = [
  { to: "/profile", label: "Profile", end: true },
  { to: "/profile/health-report", label: "Health Report" },
  { to: "/profile/bmi-calculator", label: "BMI Calculator" },
  { to: "/reports", label: "Workout Reports" },
] as const;

export function ProfileNav() {
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Profile sections" data-testid="profile-nav">
      {SECTIONS.map((section) => (
        <NavLink
          key={section.to}
          to={section.to}
          end={"end" in section ? section.end : undefined}
          className={({ isActive }) =>
            `min-h-[40px] rounded-full border px-4 py-2 text-xs font-semibold ${
              isActive ? "border-coral bg-coral text-white" : "border-border bg-white text-ink-muted"
            }`
          }
        >
          {section.label}
        </NavLink>
      ))}
    </nav>
  );
}
