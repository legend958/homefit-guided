/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        coral: "#FF5A36",
        "coral-soft": "#FFEDE9",
        "coral-dark": "#D73E1E",
        teal: "#10B981",
        "teal-soft": "#ECFDF5",
        "teal-dark": "#059669",
        canvas: "#F8FAFC",
        card: "#FFFFFF",
        ink: "#0F172A",
        "ink-muted": "#64748B",
        border: "#E2E8F0",
      },
      fontFamily: {
        headline: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Instrument Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Source Code Pro", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04)",
        sticky: "0 -1px 2px rgba(15, 23, 42, 0.04)",
      },
      spacing: {
        "page-x": "20px",
      },
    },
  },
  plugins: [],
};
