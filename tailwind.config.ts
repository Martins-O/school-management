import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "rgb(var(--color-primary-rgb) / <alpha-value>)",
          dark: "rgb(var(--color-primary-dark-rgb) / <alpha-value>)",
          light: "rgb(var(--color-primary-light-rgb) / <alpha-value>)",
        },
        on: {
          primary: "rgb(var(--color-on-primary-rgb) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--color-accent-rgb) / <alpha-value>)",
          dark: "rgb(var(--color-accent-dark-rgb) / <alpha-value>)",
          light: "rgb(var(--color-accent-light-rgb) / <alpha-value>)",
        },
        surface: "rgb(var(--color-surface-rgb) / <alpha-value>)",
        background: "rgb(var(--color-background-rgb) / <alpha-value>)",
        border: {
          DEFAULT: "rgb(var(--color-border-rgb) / <alpha-value>)",
          strong: "rgb(var(--color-border-strong-rgb) / <alpha-value>)",
        },
        text: {
          primary: "rgb(var(--color-text-primary-rgb) / <alpha-value>)",
          secondary: "rgb(var(--color-text-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--color-text-muted-rgb) / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(var(--color-success-rgb) / <alpha-value>)",
          light: "rgb(var(--color-success-light-rgb) / <alpha-value>)",
          dark: "rgb(var(--color-success-dark-rgb) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "rgb(var(--color-warning-rgb) / <alpha-value>)",
          light: "rgb(var(--color-warning-light-rgb) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--color-danger-rgb) / <alpha-value>)",
          light: "rgb(var(--color-danger-light-rgb) / <alpha-value>)",
        },
        info: {
          DEFAULT: "rgb(var(--color-info-rgb) / <alpha-value>)",
          light: "rgb(var(--color-info-light-rgb) / <alpha-value>)",
        },
        ink: "rgb(var(--color-ink-rgb) / <alpha-value>)",
        cream: "rgb(var(--color-cream-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-dm-serif-display)", "Georgia", "serif"],
        heading: ["var(--font-dm-serif-display)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "Menlo", "monospace"],
      },
      fontSize: {
        xs: ["11px", "16px"],
        sm: ["13px", "20px"],
        base: ["15px", "22px"],
        md: ["15px", "22px"],
        lg: ["17px", "26px"],
        xl: ["20px", "28px"],
        "2xl": ["24px", "32px"],
        "3xl": ["30px", "38px"],
        "4xl": ["38px", "46px"],
      },
      spacing: {
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        4.5: "18px",
        5: "20px",
        6: "24px",
        8: "32px",
        10: "40px",
        12: "48px",
        16: "64px",
      },
      borderRadius: {
        sm: "4px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
        "3xl": "28px",
        full: "9999px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(23, 33, 30, 0.05)",
        sm: "0 1px 3px rgba(23, 33, 30, 0.06), 0 1px 2px rgba(23, 33, 30, 0.04)",
        md: "0 8px 24px -12px rgba(23, 33, 30, 0.16), 0 2px 6px rgba(23, 33, 30, 0.04)",
        lg: "0 20px 45px -20px rgba(23, 33, 30, 0.24), 0 4px 12px rgba(23, 33, 30, 0.05)",
        xl: "0 32px 70px -30px rgba(12, 45, 38, 0.35), 0 8px 20px rgba(23, 33, 30, 0.08)",
      },
      backdropBlur: {
        xs: "2px",
      },
      backgroundImage: {
        "grid-white":
          "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
        "grid-dark":
          "linear-gradient(rgba(23,33,30,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(23,33,30,0.06) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "28px 28px",
      },
    },
  },
  plugins: [],
};
export default config;
