"use client";

import { useState } from "react";
import { DEFAULT_THEME, THEME_PRESETS, THEME_STORAGE_KEY, type ThemeColors, type ThemePart } from "@/lib/entities/theme.type";
import { sanitizeTheme, themeToCssVars } from "@/lib/utils/theme";

/** The theme saved in this browser, or the default. */
function readSavedTheme(): ThemeColors {
  try {
    return sanitizeTheme(JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? "null")?.colors);
  } catch {
    return DEFAULT_THEME;
  }
}

/**
 * Current theme, applied live to `<html>` and saved with its CSS variables so the inline
 * script in `app/layout.tsx` can apply it before the first paint.
 */
export function useThemePicker() {
  // Only mounted after a click (inside the modal), so localStorage is always there.
  const [theme, setTheme] = useState(readSavedTheme);

  function apply(next: ThemeColors) {
    const colors = sanitizeTheme(next);
    const vars = themeToCssVars(colors);
    for (const [name, value] of Object.entries(vars)) document.documentElement.style.setProperty(name, value);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ colors, vars }));
    } catch {
      // Private mode or full storage: the theme still applies for this visit.
    }
    setTheme(colors);
  }

  const presetId =
    THEME_PRESETS.find((preset) =>
      (Object.keys(preset.colors) as ThemePart[]).every((part) => preset.colors[part] === theme[part]),
    )?.id ?? null;

  return {
    theme,
    presetId,
    apply,
    setPart: (part: ThemePart, color: string) => apply({ ...theme, [part]: color }),
    reset: () => apply(DEFAULT_THEME),
  };
}
