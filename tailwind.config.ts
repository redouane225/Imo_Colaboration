import type { Config } from "tailwindcss";

/**
 * IMO dz design system — "warm editorial".
 *
 * The palette intentionally re-maps Tailwind's default `slate`, `brand`,
 * `emerald`, `amber`, `rose` and `blue` ramps to warm, paper-like tones so the
 * whole app (including older pages that use `text-slate-*`) inherits the new
 * look without touching every file.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm neutral — replaces the cold slate ramp.
        slate: {
          50: "#faf8f3",
          100: "#f4f0e7",
          200: "#e8e2d5",
          300: "#d6cdb9",
          400: "#ada38d",
          500: "#827965",
          600: "#625d51",
          700: "#4a463c",
          800: "#33312a",
          900: "#292822",
          950: "#1b1a16",
        },
        // Terracotta accent.
        brand: {
          50: "#fbf1ec",
          100: "#f7e3d9",
          200: "#f1bf9d",
          300: "#e7a184",
          400: "#d47f5c",
          500: "#bd5f3d",
          600: "#9e412c",
          700: "#853520",
          800: "#6c2c1c",
          900: "#57251a",
        },
        // Olive green — success / available.
        emerald: {
          50: "#eef2e7",
          100: "#e1e8d3",
          200: "#c9d5b2",
          300: "#aebf8e",
          400: "#93a76f",
          500: "#7a8f55",
          600: "#617244",
          700: "#4d5b37",
          800: "#3e492d",
          900: "#343d27",
        },
        // Sand — warning / in progress.
        amber: {
          50: "#fdf4e5",
          100: "#fae7c8",
          200: "#f4d29c",
          300: "#ecb86c",
          400: "#e19f45",
          500: "#c9822c",
          600: "#ad6921",
          700: "#8d521d",
          800: "#74431d",
          900: "#62391b",
        },
        // Clay — danger / unavailable.
        rose: {
          50: "#fbeeea",
          100: "#f7dcd3",
          200: "#efbcae",
          300: "#e39380",
          400: "#d16a53",
          500: "#bb4f38",
          600: "#9e412c",
          700: "#853520",
          800: "#6f2f20",
          900: "#5e2b1f",
        },
        // Muted teal-grey — informational.
        blue: {
          50: "#eef2f1",
          100: "#dfe7e4",
          200: "#c2d1cc",
          300: "#9db3ac",
          400: "#77918a",
          500: "#5d766f",
          600: "#4a5f59",
          700: "#3d4e49",
          800: "#34413d",
          900: "#2d3835",
        },
        ink: "#292822",
        cream: "#fffdfa",
        charcoal: "#262923",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      letterSpacing: {
        tightest: "-0.045em",
      },
      boxShadow: {
        card: "0 1px 2px rgba(41, 40, 34, 0.04), 0 14px 30px -22px rgba(41, 40, 34, 0.28)",
        lift: "0 2px 4px rgba(41, 40, 34, 0.06), 0 28px 56px -28px rgba(41, 40, 34, 0.38)",
        inset: "inset 0 1px 0 rgba(255, 255, 255, 0.6)",
      },
    },
  },
  plugins: [],
};

export default config;
