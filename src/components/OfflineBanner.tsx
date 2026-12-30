import { useEffect, useState } from "react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        left: "50%",
        bottom: 12,
        transform: "translateX(-50%)",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        borderRadius: 999,
        background: "#F8FAFC",
        color: "#334155",
        border: "1px solid #E2E8F0",
        boxShadow: "0 2px 10px rgba(15, 23, 42, 0.08)",
        fontSize: 11,
        fontWeight: 600,
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "#FF5A36", flexShrink: 0 }} />
      Offline mode — progress saved on this device
    </div>
  );
}
