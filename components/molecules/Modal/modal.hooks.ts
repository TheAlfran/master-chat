"use client";

import { useEffect, useRef } from "react";

/** Opens the native `<dialog>` as a modal once mounted (focus trap, Escape and backdrop come with it). */
export function useModalDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return dialogRef;
}
