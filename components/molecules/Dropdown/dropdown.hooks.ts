"use client";

import { type FocusEvent, type KeyboardEvent, useState } from "react";

/**
 * Open/close state for a small popup menu: closes on pick, on Escape, and when focus
 * leaves the element that gets `onBlur`/`onKeyDown` (the trigger and menu's wrapper).
 */
export function useDropdown<T>(onPick: (value: T) => void) {
  const [open, setOpen] = useState(false);

  return {
    open,
    toggle: () => setOpen((value) => !value),
    pick: (value: T) => {
      setOpen(false);
      onPick(value);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        setOpen(false);
      }
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    },
  };
}
