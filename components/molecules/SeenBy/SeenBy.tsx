import { Avatar } from "@/components/atoms/Avatar/Avatar";
import type { SeenUser } from "@/lib/entities/chat.type";

type SeenByProps = {
  users: SeenUser[];
  /** Avatars shown before the rest collapse into "+N". */
  max?: number;
};

/** "Seen" receipt: a row of tiny overlapping avatars, truncated to `max` and a +N chip. */
export function SeenBy({ users, max = 5 }: SeenByProps) {
  if (users.length === 0) return null;
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;
  const label = `Seen by ${users.map((user) => user.name).join(", ")}`;

  return (
    <div role="img" aria-label={label} title={label} className="mt-1 flex items-center justify-end -space-x-1">
      {shown.map((user) => (
        <Avatar key={user.id} name={user.name} size="2xs" className="ring-2 ring-(--part-bg)" />
      ))}
      {extra > 0 ? (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-surface-container-highest px-1 text-[9px] font-semibold tabular-nums text-on-surface-muted ring-2 ring-(--part-bg)">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}
