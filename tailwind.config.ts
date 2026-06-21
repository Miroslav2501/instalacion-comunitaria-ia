import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#f7f8f5",
        foreground: "#17201b",
        primary: "#3b6f46",
        accent: "#e96f50",
        muted: "#e7ece4"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(23, 32, 27, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
