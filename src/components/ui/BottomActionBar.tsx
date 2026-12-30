import type { ReactNode } from "react";

export function BottomActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-page-x mt-6 border-t border-border bg-white/95 px-page-x py-4 shadow-sticky backdrop-blur">
      {children}
    </div>
  );
}
