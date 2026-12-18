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

  return (
    <button
      type="button"
      onClick={() => onSelect(group.id)}
      aria-current={active ? "true" : undefined}
      className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
        active
          ? "border-hairline bg-surface-container-lowest shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          : "border-transparent hover:bg-surface-container-high"
      }`}
    >
      <Avatar name={group.name} shape="squircle" />
      <span className="min-w-0 flex-1">
        <span className={`flex items-baseline justify-between gap-2 ${reserveActions ? "pr-7 lg:pr-0" : ""}`}>
          <span className="flex min-w-0 items-center gap-1">
            <span className="truncate font-display text-sm font-semibold text-on-surface">{group.name}</span>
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
              className={`shrink-0 text-[11px] text-on-surface-faint transition-opacity ${
                reserveActions
                  ? "lg:group-hover/row:opacity-0 lg:group-focus-within/row:opacity-0 lg:group-has-[[aria-expanded=true]]/row:opacity-0"
                  : ""
              }`}
            />
          ) : null}
        </span>
        <span className={`block truncate text-xs ${reacted ? "font-medium text-on-surface" : "text-on-surface-muted"}`}>
          {subtitle}
        </span>
      </span>
    </button>
  );
}
