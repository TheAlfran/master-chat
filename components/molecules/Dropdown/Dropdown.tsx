import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/atoms/Icon/Icon";

type DropdownMenuProps = {
  label: string;
  /** Position classes against the nearest `relative` ancestor, e.g. "right-2 top-9". */
  className?: string;
  children: ReactNode;
};

/** The popup panel of a menu; pair it with `useDropdown` and fill it with `DropdownItem`s. */
export function DropdownMenu({ label, className = "", children }: DropdownMenuProps) {
  return (
    <div
      role="menu"
      aria-label={label}
      className={`absolute z-20 w-48 rounded-xl border border-hairline bg-surface-container-lowest p-1 shadow-bloom ${className}`}
    >
      {children}
    </div>
  );
}

type DropdownItemProps = {
  icon: IconName;
  label: string;
  /** Rose text for destructive choices such as Unsend. */
  danger?: boolean;
  onClick: () => void;
};

export function DropdownItem({ icon, label, danger = false, onClick }: DropdownItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-container-high focus-visible:bg-surface-container-high focus-visible:outline-none ${
        danger ? "text-destructive" : "text-on-surface"
      }`}
      onClick={onClick}
    >
      <Icon name={icon} size={16} className={danger ? "" : "text-on-surface-muted"} />
      {label}
    </button>
  );
}
