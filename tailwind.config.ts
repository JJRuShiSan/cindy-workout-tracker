import type { Config } from "tailwindcss";
import { NIGHT, PAPER } from "./src/lib/theme";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Light neutrals (suggested; the brand palette has none).
        paper: PAPER, // page background
        surface: "#FFFCF8", // tiles, buttons
        sunken: "#EFE6DD", // progress track, pills, secondary fills
        line: "#E3D7CB", // hairline borders (decorative only)
        backdrop: "#E6DCD2", // desktop area around the phone frame
        // Dark sections (landing, sign-in screens).
        night: { DEFAULT: NIGHT, muted: "#BFAFA2" }, // background; muted text on it (6.6:1)
        // Brand palette.
        ink: { DEFAULT: "#1A151B", strong: "#040303" },
        muted: "#5A4C43",
        accent: {
          DEFAULT: "#BF6B35",
          pressed: "#93532D",
          text: "#93532D", // small accent text on light backgrounds
          "on-night": "#E5935A", // links and small accent text on `night` (5.8:1)
          soft: "#E2B58F", // light copper chart segment (decorative; values are written out)
        },
        bar: "#D6C4B3", // plain chart bars (decorative; values are written out)
        camera: "#1A151B",
        // States.
        success: { DEFAULT: "#2F7D4F", tint: "#E3F1E8", text: "#276B43" }, // text: small text on the tint (5.5:1)
        danger: { DEFAULT: "#B42318", tint: "#FBE9E6", "on-night": "#FDA29B" }, // on-night: field errors on `night` (7.3:1)
      },
      fontFamily: {
        // Figtree is the main font (loaded in app/layout.tsx). Weights used: 300, 400, 500, 700.
        sans: ["var(--font-figtree)", "Helvetica", "Arial", "sans-serif"],
      },
      screens: {
        frame: "600px", // desktop: show the app inside a phone frame
        short: { raw: "(max-height: 720px)" },
        tiny: { raw: "(max-height: 580px)" },
        sideways: { raw: "(orientation: landscape) and (max-height: 480px)" },
      },
      keyframes: {
        pop: { "0%,100%": { transform: "scale(1)" }, "40%": { transform: "scale(1.08)" } },
        blink: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.45" } },
        drop: { from: { opacity: "0", transform: "translateY(-6px) scale(.98)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: {
        pop: "pop 300ms ease-out",
        blink: "blink 1s ease-in-out infinite",
        drop: "drop 160ms ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
