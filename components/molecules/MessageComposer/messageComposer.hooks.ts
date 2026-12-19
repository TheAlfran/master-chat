"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

const MAX_HEIGHT = 160;

type UseMessageComposerOptions = {
  onSend: (body: string) => Promise<boolean>;
  /** Starting text, e.g. the message being edited. Remount (change `key`) to reset. */
  initialValue?: string;
  /** Escape calls this (cancel an edit). */
  onCancel?: () => void;
  /** Called with the text on every change, for "someone is typing". */
  onTyping?: (value: string) => void;
};

export function useMessageComposer({ onSend, initialValue = "", onCancel, onTyping }: UseMessageComposerOptions) {
  const [value, setValue] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Clears at once (the thread shows the message as "Sending"); puts the text back if it fails. */
  async function submit() {
    const body = value.trim();
    if (!body) return;

    setValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    const sent = await onSend(body);
    // Keep anything typed meanwhile rather than overwrite it.
    if (!sent) setValue((current) => (current === "" ? body : current));
    textareaRef.current?.focus();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  /** Enter sends, Shift+Enter adds a new line, Escape cancels. */
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    } else if (event.key === "Escape" && onCancel) {
      event.preventDefault();
      onCancel();
    }
  }

  function onChange(element: HTMLTextAreaElement) {
    setValue(element.value);
    onTyping?.(element.value);
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`;
  }

  const trimmed = value.trim();
  return {
    textareaRef,
    value,
    canSend: trimmed.length > 0 && trimmed !== initialValue.trim(),
    onSubmit,
    onKeyDown,
    onChange,
  };
}
