import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        champagne: "#E8D8C3",
        gold: "#C6A15B",
        rose: "#D9A6A7",
        burgundy: "#542536",
        cream: "#FAF7F2",
        dark: "#24191B"
      }
    }
  },
  plugins: []
};

export default config;
