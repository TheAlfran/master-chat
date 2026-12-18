"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { CHAT_LIMITS } from "@/lib/entities/chat.type";
import { useMessageComposer } from "./messageComposer.hooks";

type MessageComposerProps = {
  placeholder?: string;
  /** Resolve `true` when the message was sent (or saved), to clear the field. */
  onSend: (body: string) => Promise<boolean>;
  /** `edit` shows an "Editing message" bar, starts from `initialValue`, and saves instead of sending. */
  mode?: "send" | "edit";
  /** Starting text. Give the composer a new `key` to reset it. */
  initialValue?: string;
  /** Cancels an edit (the × button and Escape). */
  onCancel?: () => void;
  /** Called with the text on every change, for "someone is typing". */
  onTyping?: (value: string) => void;
};

export function MessageComposer({
  placeholder = "Write a message…",
  onSend,
  mode = "send",
  initialValue,
  onCancel,
  onTyping,
}: MessageComposerProps) {
  const editing = mode === "edit";
  const { textareaRef, value, canSend, onSubmit, onKeyDown, onChange } = useMessageComposer({
    onSend,
    initialValue,
    onCancel,
    onTyping,
  });

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-hairline bg-surface-container-low/70 px-3 py-2 transition focus-within:border-primary/50 focus-within:bg-surface-container-lowest focus-within:ring-4 focus-within:ring-primary/5"
    >
      {editing ? (
        <div className="flex items-center gap-2 pb-1 text-xs text-on-surface-muted">
          <Icon name="edit" size={14} className="text-primary" />
          <span className="flex-1 font-medium text-on-surface">Editing message</span>
          <span className="hidden sm:inline">Esc to cancel</span>
          {onCancel ? (
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel editing" onClick={onCancel}>
              <Icon name="close" size={15} />
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          maxLength={CHAT_LIMITS.MESSAGE_MAX}
          placeholder={placeholder}
          aria-label={editing ? "Edit message" : "Message"}
          autoFocus={editing}
          onChange={(event) => onChange(event.target)}
          onKeyDown={onKeyDown}
          className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[14px] text-on-surface outline-none placeholder:text-on-surface-faint"
        />
        <Button
          type="submit"
          variant={canSend ? "primary" : "secondary"}
          size="send"
          disabled={!canSend}
          aria-label={editing ? "Save edit" : "Send message"}
        >
          <Icon name={editing ? "check" : "arrow-up"} size={16} />
        </Button>
      </div>
    </form>
  );
}
