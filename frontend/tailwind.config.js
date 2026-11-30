// Theme colours are CSS variables; color-mix lets opacity modifiers (bg-page/95, border-critical/40) work on them.
const withAlpha = (v) => `color-mix(in srgb, var(${v}) calc(<alpha-value> * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        page: withAlpha("--page"),
        surface: withAlpha("--surface"),
        sunken: withAlpha("--sunken"),
        ink: withAlpha("--ink"),
        "ink-2": withAlpha("--ink-2"),
        muted: withAlpha("--muted"),
        line: withAlpha("--line"),
        accent: withAlpha("--accent"),
        "accent-ink": withAlpha("--accent-ink"),
        busy: withAlpha("--busy"),
        "busy-wash": withAlpha("--busy-wash"),
        critical: withAlpha("--critical"),
        "critical-wash": withAlpha("--critical-wash"),
        weather: withAlpha("--weather"),
        "weather-wash": withAlpha("--weather-wash"),
        route: withAlpha("--route"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-ja)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "var(--font-ja)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
