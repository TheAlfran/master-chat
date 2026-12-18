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
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function submit() {
    const body = value.trim();
    if (!body || sending) return;

    setSending(true);
    const sent = await onSend(body);
    setSending(false);
    if (sent) {
      setValue("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    }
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
    sending,
    canSend: trimmed.length > 0 && !sending && trimmed !== initialValue.trim(),
    onSubmit,
    onKeyDown,
    onChange,
  };
}
