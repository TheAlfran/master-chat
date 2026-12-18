import { DEFAULT_THEME, THEME_PARTS, THEME_STORAGE_KEY, type ThemeColors } from "@/lib/entities/theme.type";

const HEX = /^#[0-9a-f]{6}$/i;
const DARK_TEXT = "#18181b";
const LIGHT_TEXT = "#ffffff";

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Readable text color on this background. */
export function textOn(hex: string): string {
  // 0.18 is where dark and light text have about equal contrast.
  return luminance(hex) > 0.18 ? DARK_TEXT : LIGHT_TEXT;
}

/** `amount` (0–1) of `b` mixed into `a`. */
export function mix(a: string, b: string, amount: number): string {
  const ca = channels(a);
  const cb = channels(b);
  return `#${ca.map((value, i) => Math.round(value + (cb[i] - value) * amount).toString(16).padStart(2, "0")).join("")}`;
}

/** Keeps only valid `#rrggbb` colors for known parts; anything else falls back to the default. */
export function sanitizeTheme(value: unknown): ThemeColors {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const result = { ...DEFAULT_THEME };
  for (const part of Object.keys(THEME_PARTS) as (keyof ThemeColors)[]) {
    const color = input[part];
    if (typeof color === "string" && HEX.test(color)) result[part] = color.toLowerCase();
  }
  return result;
}

/** Re-applies the saved theme's colors on `<html>` (validated the same way as `ThemeScript`). */
export function applySavedThemeVars() {
  try {
    const vars = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? "null")?.vars ?? {};
    for (const [name, value] of Object.entries(vars)) {
      if (/^--[a-z-]+$/.test(name) && typeof value === "string" && /^(#[0-9a-f]{6}|[0-9]{1,3}%)$/i.test(value)) {
        document.documentElement.style.setProperty(name, value);
      }
    }
  } catch {
    // Unreadable entry: keep the default theme.
  }
}

/** CSS custom properties for a theme; `globals.css` maps them onto each `[data-part]`. */
export function themeToCssVars(theme: ThemeColors): Record<string, string> {
  const surface = (part: "sidebar" | "chat" | "details") => ({
    [`--theme-${part}`]: theme[part],
    [`--theme-${part}-fg`]: textOn(theme[part]),
    // How far "raised" cards (active row) lift toward white: a lot on light, a little on dark.
    [`--theme-${part}-lift`]: luminance(theme[part]) > 0.18 ? "75%" : "8%",
  });

  return {
    "--primary": theme.accent,
    "--primary-container": mix(theme.accent, "#ffffff", 0.15),
    "--on-primary": textOn(theme.accent),
    ...surface("sidebar"),
    ...surface("chat"),
    ...surface("details"),
    "--bubble-own": theme.myBubble,
    "--bubble-own-fg": textOn(theme.myBubble),
    "--bubble-other": theme.theirBubble,
    "--bubble-other-fg": textOn(theme.theirBubble),
  };
}
