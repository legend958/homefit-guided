import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

const OnboardingPage = lazy(() => import("@/pages/OnboardingPage").then((m) => ({ default: m.OnboardingPage })));
const HomePage = lazy(() => import("@/pages/HomePage").then((m) => ({ default: m.HomePage })));
const WorkoutPreviewPage = lazy(() => import("@/pages/WorkoutPreviewPage").then((m) => ({ default: m.WorkoutPreviewPage })));
const ActiveSessionPage = lazy(() => import("@/pages/ActiveSessionPage").then((m) => ({ default: m.ActiveSessionPage })));
const WorkoutCompletePage = lazy(() => import("@/pages/WorkoutCompletePage").then((m) => ({ default: m.WorkoutCompletePage })));
const ReportsPage = lazy(() => import("@/pages/ReportsPage").then((m) => ({ default: m.ReportsPage })));
const PersonalizedPage = lazy(() => import("@/pages/PersonalizedPage").then((m) => ({ default: m.PersonalizedPage })));
const ProfilePage = lazy(() => import("@/pages/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const HealthReportPage = lazy(() => import("@/pages/HealthReportPage").then((m) => ({ default: m.HealthReportPage })));
const BmiCalculatorPage = lazy(() => import("@/pages/BmiCalculatorPage").then((m) => ({ default: m.BmiCalculatorPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));

function RouteFallback() {
  return (
    <main className="page-wrap" aria-busy="true" aria-live="polite">
      <p className="text-sm text-ink-muted">Loading...</p>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/workout/:planId" element={<WorkoutPreviewPage />} />
        <Route path="/workout/:planId/session" element={<ActiveSessionPage />} />
        <Route path="/workout/:planId/complete" element={<WorkoutCompletePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/personalized" element={<PersonalizedPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/health-report" element={<HealthReportPage />} />
        <Route path="/profile/bmi-calculator" element={<BmiCalculatorPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
