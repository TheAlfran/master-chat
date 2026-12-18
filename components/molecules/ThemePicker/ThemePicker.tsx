"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Modal } from "@/components/molecules/Modal/Modal";
import { THEME_PARTS, THEME_PRESETS, type ThemeColors, type ThemePart } from "@/lib/entities/theme.type";
import { useThemePicker } from "./themePicker.hooks";

/** Mini preview of a theme: sidebar, chat with both bubble colors, details column. */
function ThemeSwatch({ colors }: { colors: ThemeColors }) {
  return (
    <span aria-hidden="true" className="flex h-12 w-full overflow-hidden rounded-xl ghost-border">
      <span className="w-1/4" style={{ background: colors.sidebar }}>
        <span className="m-1.5 block h-1.5 w-3 rounded-full" style={{ background: colors.accent }} />
      </span>
      <span className="flex flex-1 flex-col justify-center gap-1 px-1.5" style={{ background: colors.chat }}>
        <span className="block h-2 w-2/3 rounded-full" style={{ background: colors.theirBubble }} />
        <span className="ml-auto block h-2 w-1/2 rounded-full" style={{ background: colors.myBubble }} />
      </span>
      <span className="w-1/6" style={{ background: colors.details }} />
    </span>
  );
}

/** Theme settings: ready-made themes, or a color (native color picker) for each part of the app. */
export function ThemePicker({ onClose }: { onClose: () => void }) {
  const picker = useThemePicker();

  return (
    <Modal
      title="Theme"
      icon="palette"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={picker.reset}>
            Reset to default
          </Button>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <h3 className="pb-2 font-display text-xs font-semibold text-on-surface-muted">Themes</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEME_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={picker.presetId === preset.id}
            onClick={() => picker.apply(preset.colors)}
            className={`space-y-1.5 rounded-2xl p-1.5 text-left text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-high ${
              picker.presetId === preset.id ? "bg-surface-container-high ring-2 ring-primary" : ""
            }`}
          >
            <ThemeSwatch colors={preset.colors} />
            <span className="block px-1">{preset.name}</span>
          </button>
        ))}
      </div>

      <h3 className="pb-2 pt-5 font-display text-xs font-semibold text-on-surface-muted">
        Customize each part
      </h3>
      <ul className="space-y-1">
        {(Object.keys(THEME_PARTS) as ThemePart[]).map((part) => (
          <li key={part}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-surface-container-high">
              <input
                type="color"
                value={picker.theme[part]}
                onChange={(event) => picker.setPart(part, event.target.value)}
                className="size-9 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-on-surface">{THEME_PARTS[part].label}</span>
                <span className="block text-xs text-on-surface-muted">{THEME_PARTS[part].hint}</span>
              </span>
              <code className="text-xs text-on-surface-muted">{picker.theme[part]}</code>
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
