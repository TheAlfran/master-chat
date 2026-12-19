"use client";

import { useState } from "react";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { ActiveContacts } from "@/components/molecules/ActiveContacts/ActiveContacts";
import { AccountActions } from "@/components/molecules/AccountActions/AccountActions";
import { CreateGroupDialog } from "@/components/molecules/CreateGroupDialog/CreateGroupDialog";
import { GroupActionsMenu, type GroupActionKind } from "@/components/molecules/GroupActionsMenu/GroupActionsMenu";
import { GroupListItem } from "@/components/molecules/GroupListItem/GroupListItem";
import { GroupSettingsDialog } from "@/components/molecules/GroupSettingsDialog/GroupSettingsDialog";
import { Notice } from "@/components/molecules/Notice/Notice";
import { SearchInput } from "@/components/molecules/SearchInput/SearchInput";
import { CHAT_LIMITS, type ChatGroupSummary, type Contact, type MuteOption } from "@/lib/entities/chat.type";

type ChatSidebarProps = {
  user: { id: string; name: string; email: string };
  groups: ChatGroupSummary[];
  activeGroupId: string | null;
  error: string | null;
  onSelect: (groupId: string) => void;
  onCreate: (name: string) => Promise<boolean>;
  onArchive: (groupId: string, archived: boolean) => void;
  onMute: (groupId: string, option: MuteOption | "unmute") => void;
  /** People you share a group with, for the strip at the top. */
  contacts: Contact[];
  /** Opens a profile (yours from the footer, others from the strip). */
  onOpenProfile: (userId: string) => void;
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
  contacts,
  onOpenProfile,
}: ChatSidebarProps) {
  const [creating, setCreating] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState<{ group: ChatGroupSummary; kind: GroupActionKind } | null>(null);
  const openConfirm = (group: ChatGroupSummary, kind: GroupActionKind) => setConfirming({ group, kind });
  const needle = query.trim().toLowerCase();
  const shown = needle ? groups.filter((group) => group.name.toLowerCase().includes(needle)) : groups;
  const joined = shown.filter((group) => group.isMember && !group.archived);
  const archived = shown.filter((group) => group.isMember && group.archived);
  const discover = shown.filter((group) => !group.isMember);
  // Back to the main list once nothing is archived any more.
  const viewingArchived = showArchived && archived.length > 0;
  const listed = viewingArchived ? archived : joined;

  return (
    <aside data-part="sidebar" className="relative flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 px-5 pb-1 pt-6 lg:h-16 lg:border-b lg:border-hairline lg:px-4 lg:py-0">
        <h1 className="font-display text-3xl font-bold tracking-tight text-on-surface lg:text-lg lg:font-semibold">Chats</h1>
        <div className="flex items-center gap-1 max-lg:hidden">
          <Button size="icon-sm" aria-label="New group" title="New group" onClick={() => setCreating(true)}>
            <Icon name="compose" size={16} />
          </Button>
        </div>
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => onOpenProfile(user.id)}
            aria-label="Your profile"
            title="Your profile"
            className="rounded-full ring-2 ring-transparent transition hover:ring-primary/30 focus-visible:outline-none focus-visible:ring-primary/50"
          >
            <Avatar name={user.name} size="sm" />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-4 max-lg:pb-24">
        <ActiveContacts contacts={contacts} onOpenProfile={onOpenProfile} />
        <div className="px-1">
          <SearchInput variant="pill" value={query} onChange={setQuery} placeholder="Search chats" maxLength={CHAT_LIMITS.GROUP_NAME_MAX} />
        </div>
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
              {needle
                ? `No chats match “${query.trim()}”.`
                : archived.length > 0
                  ? "All your chats are archived."
                  : "No groups yet. Create one or join below."}
            </p>
          ) : (
            <ul className="max-lg:divide-y max-lg:divide-hairline lg:space-y-1">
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
            <ul className="max-lg:divide-y max-lg:divide-hairline lg:space-y-1">
              {discover.map((group) => (
                <li key={group.id}>
                  <GroupListItem group={group} active={group.id === activeGroupId} onSelect={onSelect} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {/* Phones: floating + (the footer is hidden there, so it sits at the bottom of the list). */}
      <Button
        size="fab"
        aria-label="New group"
        title="New group"
        onClick={() => setCreating(true)}
        className="absolute bottom-5 right-5 lg:hidden"
      >
        <Icon name="compose" size={22} />
      </Button>

      {creating ? <CreateGroupDialog onCreate={onCreate} onClose={() => setCreating(false)} /> : null}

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

      <footer className="hidden shrink-0 items-center gap-2.5 border-t border-hairline px-3 py-3 lg:flex">
        <button
          type="button"
          onClick={() => onOpenProfile(user.id)}
          title="Your profile"
          className="text-left -m-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 transition hover:bg-surface-container-high"
        >
          <Avatar name={user.name} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-on-surface">{user.name}</span>
            <span className="block truncate text-xs text-on-surface-muted">{user.email}</span>
          </span>
        </button>
        <AccountActions />
      </footer>
    </aside>
  );
}
