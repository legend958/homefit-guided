import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
}

export function Card({ children, interactive = false, className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-lg border border-border bg-white shadow-card ${interactive ? "transition-colors duration-150 hover:border-coral/40" : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
