import { AppRoutes } from "./routes";
import { OfflineBanner } from "@/components/OfflineBanner";

export function App() {
  return (
    <div className="app-shell">
      <AppRoutes />
      <OfflineBanner />
    </div>
  );
}
