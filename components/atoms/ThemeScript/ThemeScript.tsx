"use client";

import { useLayoutEffect } from "react";
import { THEME_STORAGE_KEY } from "@/lib/entities/theme.type";
import { applySavedThemeVars } from "@/lib/utils/theme";

/**
 * Same as `applySavedThemeVars`, as an inline script that runs while the HTML is parsed, before
 * the first paint. Only `--name` properties with a `#rrggbb` or `NN%` value are applied, so a
 * tampered localStorage entry can't inject CSS.
 */
const script = `try{var v=(JSON.parse(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}))||{}).vars||{};for(var k in v){if(/^--[a-z-]+$/.test(k)&&/^(#[0-9a-f]{6}|[0-9]{1,3}%)$/i.test(v[k]))document.documentElement.style.setProperty(k,v[k])}}catch(e){}`;

/** Applies the saved theme (ThemePicker) before first paint. Render once, in the root layout. */
export function ThemeScript() {
  // Dev Strict Mode remounts <html> and drops the styles the script set; put them back. No-op in production.
  useLayoutEffect(applySavedThemeVars, []);

  return (
    <script
      // Executable only in the server HTML; React warns about rendering runnable <script> on the client.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
