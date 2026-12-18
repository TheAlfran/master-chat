import { expect, test } from "bun:test";
import { DEFAULT_THEME } from "@/lib/entities/theme.type";
import { mix, sanitizeTheme, textOn, themeToCssVars } from "./theme";

test("text color contrasts with the background", () => {
  expect(textOn("#ffffff")).toBe("#18181b");
  expect(textOn("#141824")).toBe("#ffffff");
  expect(textOn("#0a5c66")).toBe("#ffffff");
});

test("mix blends toward the second color", () => {
  expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  expect(mix("#123456", "#ffffff", 0)).toBe("#123456");
});

test("sanitizeTheme drops anything that isn't a #rrggbb color", () => {
  const theme = sanitizeTheme({ accent: "#ABCDEF", sidebar: "red; background:url(x)", chat: 5, extra: "#000000" });
  expect(theme.accent).toBe("#abcdef");
  expect(theme.sidebar).toBe(DEFAULT_THEME.sidebar);
  expect(theme.chat).toBe(DEFAULT_THEME.chat);
  expect("extra" in theme).toBe(false);
  expect(sanitizeTheme("nope")).toEqual(DEFAULT_THEME);
});

test("css vars cover every part", () => {
  const vars = themeToCssVars(DEFAULT_THEME);
  expect(vars["--primary"]).toBe("#0f766e");
  expect(vars["--theme-sidebar-fg"]).toBe("#18181b");
  expect(vars["--bubble-own-fg"]).toBe("#ffffff");
});
