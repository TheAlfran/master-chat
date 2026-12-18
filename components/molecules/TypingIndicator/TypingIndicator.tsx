import type { TypingUser } from "@/lib/entities/chat.type";

/** "Maya is typing", "Maya and Leo are typing", "3 people are typing". */
export function describeTyping(users: TypingUser[]): string {
  if (users.length === 1) return `${users[0].name} is typing`;
  if (users.length === 2) return `${users[0].name} and ${users[1].name} are typing`;
  return `${users.length} people are typing`;
}

type TypingIndicatorProps = {
  users: TypingUser[];
};

/** Who else is typing, with animated dots. Keeps its height when empty so the thread doesn't jump. */
export function TypingIndicator({ users }: TypingIndicatorProps) {
  return (
    <div className="flex h-5 items-center gap-1.5 px-2 text-xs text-on-surface-muted" aria-live="polite">
      {users.length > 0 ? (
        <>
          <span className="flex gap-0.5" aria-hidden="true">
            <span className="typing-dot size-1 rounded-full bg-current" />
            <span className="typing-dot size-1 rounded-full bg-current" />
            <span className="typing-dot size-1 rounded-full bg-current" />
          </span>
          <span className="truncate">{describeTyping(users)}</span>
        </>
      ) : null}
    </div>
  );
}
