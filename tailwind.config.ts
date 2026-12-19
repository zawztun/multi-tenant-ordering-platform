import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "var(--color-primary)",
        "primary-fg": "var(--color-primary-fg)",
        accent: "var(--color-accent)",
        "accent-fg": "var(--color-accent-fg)",
        surface: "var(--color-surface)",
        canvas: "var(--color-bg)",
        ink: "var(--color-text)",
        muted: "var(--color-muted)",
      },
      borderRadius: {
        theme: "var(--radius-card)",
        btn: "var(--radius-button)",
      },
      fontFamily: {
        heading: "var(--font-heading)",
        body: "var(--font-body)",
      },
    },
  },
  plugins: [],
};

export default config;
