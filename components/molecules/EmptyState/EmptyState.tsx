import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/atoms/Icon/Icon";

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <span className="mb-4 inline-flex size-14 items-center justify-center rounded-2xl bg-surface-container-high text-primary">
        <Icon name={icon} size={26} />
      </span>
      <h2 className="font-display text-lg font-semibold text-on-surface">{title}</h2>
      {description ? <p className="mt-1 max-w-xs text-sm text-on-surface-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
