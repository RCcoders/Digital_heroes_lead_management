import type { Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1A1F2E",
        slate: {
          DEFAULT: "#4B5563",
          50: "#F9FAFB",
          100: "#F3F4F6",
          200: "#E5E7EB",
          300: "#D1D5DB",
          400: "#9CA3AF",
          500: "#6B7280",
          600: "#4B5563",
          700: "#374151",
          800: "#1F2937",
          900: "#111827",
        },
        fog: "#F3F4F6",
        surface: "#FFFFFF",
        border: "#E5E7EB",
        sage: {
          DEFAULT: "#3D6B5C",
          light: "#EAF2EF",
          dark: "#2D5043",
          muted: "#C4D9D3",
        },
        amber: {
          DEFAULT: "#B45309",
          light: "#FEF3C7",
        },
        emerald: {
          DEFAULT: "#15803D",
          light: "#DCFCE7",
        },
        crimson: {
          DEFAULT: "#DC2626",
          light: "#FEE2E2",
        },
        violet: {
          DEFAULT: "#7C3AED",
          light: "#EDE9FE",
        },
        sky: {
          DEFAULT: "#0284C7",
          light: "#E0F2FE",
        },
      },
      fontFamily: {
        display: ["DM Serif Display", ...fontFamily.serif],
        sans: ["Inter", ...fontFamily.sans],
      },
      fontSize: {
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.75rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        display: ["2.5rem", { lineHeight: "2.75rem", letterSpacing: "-0.02em" }],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.04)",
        "card-hover": "0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.04)",
        ring: "0 0 0 3px rgb(61 107 92 / 0.2)",
      },
      borderRadius: {
        DEFAULT: "0.5rem",
        sm: "0.375rem",
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(-8px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "badge-stamp": {
          "0%": { clipPath: "inset(0 100% 0 0)" },
          "100%": { clipPath: "inset(0 0% 0 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulse: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        "slide-in": "slide-in 0.2s ease-out",
        "badge-stamp": "badge-stamp 0.3s ease-out forwards",
        shimmer: "shimmer 1.5s infinite linear",
        pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
