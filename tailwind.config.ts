import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./context/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#10212d",
        mist: "#eef4f6",
        teal: "#0f766e",
        sand: "#f7eedf",
        coral: "#d97757",
        sage: "#9dc08b",
        positive: "#22c55e",
        negative: "#ef4444",
        neutral: "#3b82f6",
      },
      boxShadow: {
        card: "0 18px 55px rgba(16, 33, 45, 0.12)",
      },
      fontFamily: {
        display: ["var(--font-inter)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
