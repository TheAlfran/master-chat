import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Icon } from "@/components/atoms/Icon/Icon";
import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { type ChatGroupSummary, REACTIONS, showsReaction } from "@/lib/entities/chat.type";

type GroupListItemProps = {
  group: ChatGroupSummary;
  active?: boolean;
  onSelect: (groupId: string) => void;
  /**
   * The card has a `•••` menu in its top-right corner (`GroupActionsMenu`, inside a
   * `group/row` wrapper): below lg the time moves left to make room; from lg it fades out
   * while the menu shows (hover, focus, open).
   */
  reserveActions?: boolean;
};

export function GroupListItem({ group, active = false, onSelect, reserveActions = false }: GroupListItemProps) {
  const reacted = showsReaction(group);
  const subtitle = reacted
    ? `${group.lastReaction.reactorName} reacted ${REACTIONS[group.lastReaction.reaction]} to “${group.lastReaction.body}”`
    : group.lastMessage
      ? `${group.lastMessage.authorName}: ${group.lastMessage.unsent ? "Message unsent" : group.lastMessage.body}`
      : `${group.memberCount} ${group.memberCount === 1 ? "member" : "members"}`;
  const time = reacted ? group.lastReaction.at : group.lastMessage?.createdAt;
  // The open chat is being read: no badge even if the list refresh is a beat behind.
  const unread = active ? 0 : group.unreadCount;

  return (
    <button
      type="button"
      onClick={() => onSelect(group.id)}
      aria-current={active ? "true" : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-3.5 text-left transition-colors ${
        // Phones show the list or the chat, never both, so the open chat needs no highlight there.
        active ? "lg:bg-surface-container-high" : "hover:bg-surface-container-high/60"
      }`}
    >
      <Avatar name={group.name} shape="squircle" />
      <span className="min-w-0 flex-1">
        <span className={`flex items-center justify-between gap-2 ${reserveActions ? "pr-7 lg:pr-0" : ""}`}>
          <span className="flex min-w-0 items-center gap-1">
            <span className={`truncate font-display text-sm text-on-surface ${unread ? "font-bold" : "font-semibold"}`}>{group.name}</span>
            {group.mutedUntil ? (
              <>
                <Icon name="bell-off" size={13} className="shrink-0 text-on-surface-faint" />
                <span className="sr-only">(muted)</span>
              </>
            ) : null}
          </span>
          {time ? (
            <TimeText
              iso={time}
              format="relative"
              className={`shrink-0 text-[13px] leading-none transition-opacity ${unread ? "font-semibold text-primary" : "text-on-surface-faint"} ${
                reserveActions
                  ? "lg:group-hover/row:opacity-0 lg:group-focus-within/row:opacity-0 lg:group-has-[[aria-expanded=true]]/row:opacity-0"
                  : ""
              }`}
            />
          ) : null}
        </span>
        <span className="flex items-center gap-2">
          <span
            className={`block min-w-0 flex-1 truncate text-xs ${
              unread ? "font-semibold text-on-surface" : reacted ? "font-medium text-on-surface" : "text-on-surface-muted"
            }`}
          >
            {subtitle}
          </span>
          {unread ? (
            <span
              className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                group.mutedUntil ? "bg-surface-container-highest text-on-surface-muted" : "bg-primary text-on-primary"
              }`}
            >
              {unread > 99 ? "99+" : unread}
              <span className="sr-only"> unread</span>
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}
