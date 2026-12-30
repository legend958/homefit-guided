import { useEffect } from "react";
import type { Dispatch } from "react";
import type { SessionAction, SessionState } from "./sessionTypes";

export function useSessionTimer(state: SessionState, dispatch: Dispatch<SessionAction>) {
  useEffect(() => {
    if (state.status !== "work_active" && state.status !== "rest_active") return;
    if (!state.phaseEndsAtMs) return; // manual reps phase

    const tickNow = () => dispatch({ type: "TICK", nowMs: Date.now() });
    const id = window.setInterval(tickNow, 250);

    document.addEventListener("visibilitychange", tickNow);
    window.addEventListener("focus", tickNow);
    window.addEventListener("pageshow", tickNow);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tickNow);
      window.removeEventListener("focus", tickNow);
      window.removeEventListener("pageshow", tickNow);
    };
  }, [state.status, state.phaseEndsAtMs, dispatch]);
}
