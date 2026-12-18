"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Icon, type IconName } from "@/components/atoms/Icon/Icon";
import { DropdownItem, DropdownMenu } from "@/components/molecules/Dropdown/Dropdown";
import { useDropdown } from "@/components/molecules/Dropdown/dropdown.hooks";
import type { ChatGroupSummary } from "@/lib/entities/chat.type";

/** What the user picked in the ••• menu; each one is confirmed in `GroupSettingsDialog`. */
export type GroupActionKind = "mute" | "unmute" | "archive" | "unarchive";

type GroupActionsMenuProps = {
  group: ChatGroupSummary;
  onAction: (kind: GroupActionKind) => void;
};

/**
 * ••• button in the top-right corner of a group card, with the chat's own settings (mute,
 * archive). Render it inside a `relative group/row` wrapper next to `GroupListItem`: it
 * positions itself against that wrapper. Always visible below lg; from lg on hover, focus or open.
 */
export function GroupActionsMenu({ group, onAction }: GroupActionsMenuProps) {
  const menu = useDropdown<GroupActionKind>(onAction);
  const items: { kind: GroupActionKind; label: string; icon: IconName }[] = [
    group.mutedUntil
      ? { kind: "unmute", label: "Unmute notifications", icon: "bell" }
      : { kind: "mute", label: "Mute notifications", icon: "bell-off" },
    group.archived
      ? { kind: "unarchive", label: "Unarchive chat", icon: "archive" }
      : { kind: "archive", label: "Archive chat", icon: "archive" },
  ];

  return (
    <div onBlur={menu.onBlur} onKeyDown={menu.onKeyDown}>
      <Button
        variant="ghost"
        size="square-xs"
        aria-label={`Options for ${group.name}`}
        title="Options"
        aria-haspopup="menu"
        aria-expanded={menu.open}
        className="absolute right-2 top-2 opacity-100 transition-opacity aria-expanded:opacity-100 lg:opacity-0 lg:group-focus-within/row:opacity-100 lg:group-hover/row:opacity-100"
        onClick={menu.toggle}
      >
        <Icon name="more" size={16} />
      </Button>

      {menu.open ? (
        <DropdownMenu label={`Options for ${group.name}`} className="right-2 top-9">
          {items.map((item) => (
            <DropdownItem key={item.kind} icon={item.icon} label={item.label} onClick={() => menu.pick(item.kind)} />
          ))}
        </DropdownMenu>
      ) : null}
    </div>
  );
}
