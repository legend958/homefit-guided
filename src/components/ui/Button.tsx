import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  children: ReactNode;
}

const styles: Record<Variant, string> = {
  primary:
    "min-h-[48px] px-6 py-3 rounded-md bg-coral text-white font-headline text-[15px] font-semibold hover:bg-coral-dark",
  secondary:
    "min-h-[48px] px-5 py-3 rounded-md border border-border bg-white text-ink font-headline text-[15px] font-semibold hover:bg-slate-50",
  tertiary:
    "min-h-[48px] px-4 py-3 rounded-md bg-transparent text-ink-muted font-headline text-[15px] font-semibold hover:bg-slate-50 hover:text-ink",
  icon: "h-12 w-12 min-h-[48px] min-w-[48px] rounded-full border border-border bg-white text-ink hover:bg-slate-50 p-0",
};

export function Button({ variant = "primary", fullWidth, className = "", children, type = "button", ...props }: ButtonProps) {
  const widthClass = variant === "icon" ? "" : fullWidth || variant === "primary" ? "w-full" : "";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
