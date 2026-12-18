"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { DropdownItem, DropdownMenu } from "@/components/molecules/Dropdown/Dropdown";
import { useDropdown } from "@/components/molecules/Dropdown/dropdown.hooks";

type MessageActionsMenuProps = {
  onEdit?: () => void;
  onUnsend?: () => void;
  /** Which edge of the ••• button the menu lines up with: "end" for your own messages. */
  align?: "start" | "end";
};

/** ••• button beside your own message with Edit and Unsend. Opens upward, like the reaction picker. */
export function MessageActionsMenu({ onEdit, onUnsend, align = "start" }: MessageActionsMenuProps) {
  const menu = useDropdown<() => void>((action) => action());

  return (
    <div className="relative" onBlur={menu.onBlur} onKeyDown={menu.onKeyDown}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Message options"
        title="More"
        aria-haspopup="menu"
        aria-expanded={menu.open}
        onClick={menu.toggle}
      >
        <Icon name="more" size={15} />
      </Button>

      {menu.open ? (
        <DropdownMenu label="Message options" className={`bottom-full mb-1 ${align === "end" ? "right-0" : "left-0"}`}>
          {onEdit ? <DropdownItem icon="edit" label="Edit" onClick={() => menu.pick(onEdit)} /> : null}
          {onUnsend ? <DropdownItem icon="trash" label="Unsend" danger onClick={() => menu.pick(onUnsend)} /> : null}
        </DropdownMenu>
      ) : null}
    </div>
  );
}
