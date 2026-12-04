import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Light neutrals (suggested; the brand palette has none).
        paper: "#F6F1EC", // page background
        surface: "#FFFCF8", // tiles, buttons
        sunken: "#EFE6DD", // progress track, pills, secondary fills
        line: "#E3D7CB", // hairline borders (decorative only)
        backdrop: "#E6DCD2", // desktop area around the phone frame
        // Brand palette.
        ink: { DEFAULT: "#1A151B", strong: "#040303" },
        muted: "#5A4C43",
        accent: { DEFAULT: "#BF6B35", pressed: "#93532D", text: "#93532D" },
        camera: "#1A151B",
        // States.
        success: { DEFAULT: "#2F7D4F", tint: "#E3F1E8" },
        danger: { DEFAULT: "#B42318", tint: "#FBE9E6" },
      },
      fontFamily: {
        // Helvetica Neue is the main font. Weights used: 300, 400, 500, 700.
        sans: ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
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
      },
      animation: {
        pop: "pop 300ms ease-out",
        blink: "blink 1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
