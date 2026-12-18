"use client";

import { useState } from "react";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { CreateGroupDialog } from "@/components/molecules/CreateGroupDialog/CreateGroupDialog";
import { GroupActionsMenu, type GroupActionKind } from "@/components/molecules/GroupActionsMenu/GroupActionsMenu";
import { GroupListItem } from "@/components/molecules/GroupListItem/GroupListItem";
import { GroupSettingsDialog } from "@/components/molecules/GroupSettingsDialog/GroupSettingsDialog";
import { Notice } from "@/components/molecules/Notice/Notice";
import { NotificationToggle } from "@/components/molecules/NotificationToggle/NotificationToggle";
import { ThemePicker } from "@/components/molecules/ThemePicker/ThemePicker";
import { signOutAction } from "@/lib/domain/actions/auth.actions";
import type { ChatGroupSummary, MuteOption } from "@/lib/entities/chat.type";

type ChatSidebarProps = {
  user: { name: string; email: string };
  groups: ChatGroupSummary[];
  activeGroupId: string | null;
  error: string | null;
  onSelect: (groupId: string) => void;
  onCreate: (name: string) => Promise<boolean>;
  onArchive: (groupId: string, archived: boolean) => void;
  onMute: (groupId: string, option: MuteOption | "unmute") => void;
  /** Closes the sidebar when it is a drawer (below lg); the × button is hidden from lg. */
  onClose?: () => void;
};

/** A joined group's card with its ••• menu in the top-right corner. */
function MemberRow({
  group,
  active,
  onSelect,
  onAction,
}: {
  group: ChatGroupSummary;
  active: boolean;
  onSelect: (groupId: string) => void;
  onAction: (group: ChatGroupSummary, kind: GroupActionKind) => void;
}) {
  return (
    <li className="group/row relative">
      <GroupListItem group={group} active={active} onSelect={onSelect} reserveActions />
      <GroupActionsMenu group={group} onAction={(kind) => onAction(group, kind)} />
    </li>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-xs font-semibold text-on-surface-muted">{children}</h2>;
}

export function ChatSidebar({
  user,
  groups,
  activeGroupId,
  error,
  onSelect,
  onCreate,
  onArchive,
  onMute,
  onClose,
}: ChatSidebarProps) {
  const [creating, setCreating] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [confirming, setConfirming] = useState<{ group: ChatGroupSummary; kind: GroupActionKind } | null>(null);
  const openConfirm = (group: ChatGroupSummary, kind: GroupActionKind) => setConfirming({ group, kind });
  const joined = groups.filter((group) => group.isMember && !group.archived);
  const archived = groups.filter((group) => group.isMember && group.archived);
  const discover = groups.filter((group) => !group.isMember);
  // Back to the main list once nothing is archived any more.
  const viewingArchived = showArchived && archived.length > 0;
  const listed = viewingArchived ? archived : joined;

  return (
    <aside data-part="sidebar" className="flex h-full flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-hairline px-4">
        <h1 className="font-display text-lg font-semibold tracking-tight text-on-surface">Chats</h1>
        <div className="flex items-center gap-1">
          <Button size="square-sm" aria-label="New group" title="New group" onClick={() => setCreating(true)}>
            <Icon name="plus" size={16} />
          </Button>
          {onClose ? (
            <Button variant="ghost" size="square-sm" aria-label="Close chats" className="lg:hidden" onClick={onClose}>
              <Icon name="close" size={16} />
            </Button>
          ) : null}
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {error ? <Notice>{error}</Notice> : null}

        <section className="space-y-2">
          <div className="flex items-center justify-between px-2.5">
            <SectionTitle>{viewingArchived ? "Archived chats" : "Your groups"}</SectionTitle>
            {archived.length > 0 ? (
              <button
                type="button"
                aria-pressed={viewingArchived}
                onClick={() => setShowArchived((value) => !value)}
                className={`rounded-lg px-2 py-0.5 text-xs font-medium tabular-nums transition-colors ${
                  viewingArchived
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface-muted hover:bg-surface-container-high hover:text-on-surface"
                }`}
              >
                {`Archived (${archived.length})`}
              </button>
            ) : null}
          </div>
          {listed.length === 0 ? (
            <p className="px-2.5 text-sm text-on-surface-muted">
              {archived.length > 0 ? "All your chats are archived." : "No groups yet. Create one or join below."}
            </p>
          ) : (
            <ul className="space-y-1">
              {listed.map((group) => (
                <MemberRow
                  key={group.id}
                  group={group}
                  active={group.id === activeGroupId}
                  onSelect={onSelect}
                  onAction={openConfirm}
                />
              ))}
            </ul>
          )}
        </section>

        {discover.length > 0 && !viewingArchived ? (
          <section className="space-y-2">
            <div className="px-2.5">
              <SectionTitle>Discover</SectionTitle>
            </div>
            <ul className="space-y-1">
              {discover.map((group) => (
                <li key={group.id}>
                  <GroupListItem group={group} active={group.id === activeGroupId} onSelect={onSelect} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {creating ? <CreateGroupDialog onCreate={onCreate} onClose={() => setCreating(false)} /> : null}

      {themeOpen ? <ThemePicker onClose={() => setThemeOpen(false)} /> : null}

      {confirming ? (
        <GroupSettingsDialog
          groupName={confirming.group.name}
          kind={confirming.kind}
          onCancel={() => setConfirming(null)}
          onConfirm={(option) => {
            const { group, kind } = confirming;
            setConfirming(null);
            if (kind === "archive" || kind === "unarchive") onArchive(group.id, kind === "archive");
            else onMute(group.id, kind === "mute" && option ? option : "unmute");
          }}
        />
      ) : null}

      <footer className="flex shrink-0 items-center gap-2.5 border-t border-hairline px-3 py-3">
        <Avatar name={user.name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-on-surface">{user.name}</p>
          <p className="truncate text-xs text-on-surface-muted">{user.email}</p>
        </div>
        <Button variant="ghost" size="square-sm" aria-label="Theme" title="Theme" onClick={() => setThemeOpen(true)}>
          <Icon name="palette" size={18} />
        </Button>
        <NotificationToggle />
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="square-sm" aria-label="Sign out" title="Sign out">
            <Icon name="logout" size={18} />
          </Button>
        </form>
      </footer>
    </aside>
  );
}
