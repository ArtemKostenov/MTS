import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17181c",
        muted: "#667085",
        line: "#e8ebf2",
        surface: "#f5f7fb",
        panel: "#f0f3f9",
        accent: "#5f25e0",
        accentSoft: "#efe8ff",
        success: "#1f9d63",
        warning: "#f59e0b",
        danger: "#e04b5a",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 16px 40px rgba(17, 24, 39, 0.08)",
        float: "0 12px 30px rgba(95, 37, 224, 0.14)",
      },
      backgroundImage: {
        halo: "radial-gradient(circle at top, rgba(95,37,224,0.08), transparent 35%)",
      },
    },
  },
  plugins: [],
} satisfies Config;
