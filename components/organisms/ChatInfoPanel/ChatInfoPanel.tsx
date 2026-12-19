"use client";

import { useState } from "react";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { SearchInput } from "@/components/molecules/SearchInput/SearchInput";
import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { Notice } from "@/components/molecules/Notice/Notice";
import { CHAT_LIMITS, type ChatGroupSummary } from "@/lib/entities/chat.type";
import { useGroupMembers, useMessageSearch } from "./chatInfoPanel.hooks";

type ChatInfoPanelProps = {
  group: ChatGroupSummary;
  currentUserId: string;
  /** Scroll the thread to a message; false when it isn't loaded in the thread. */
  onJumpTo: (messageId: string) => boolean;
  /** Called after the inline "Leave [group]?" confirmation. */
  onLeave: () => void;
  onClose: () => void;
  /** Opens a member's profile. */
  onOpenProfile: (userId: string) => void;
};

function SectionTitle({ children }: { children: string }) {
  return (
    <h3 className="pb-2 font-display text-xs font-semibold tabular-nums text-on-surface-muted">{children}</h3>
  );
}

/** Group details column: the group, search in the conversation, members, leave (two-step). */
export function ChatInfoPanel({ group, currentUserId, onJumpTo, onLeave, onClose, onOpenProfile }: ChatInfoPanelProps) {
  const { members, error: membersError } = useGroupMembers(group.id, group.memberCount);
  const search = useMessageSearch(group.id);
  const memberLabel = `${group.memberCount} ${group.memberCount === 1 ? "member" : "members"}`;
  const [confirmLeave, setConfirmLeave] = useState(false);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-hairline px-3 sm:px-5">
        {/* Full screen on phones: a back arrow like Messenger; a × on the side panel from sm. */}
        <span className="sm:hidden">
          <Button variant="ghost" size="square" aria-label="Back to chat" onClick={onClose}>
            <Icon name="back" size={18} />
          </Button>
        </span>
        <h2 className="flex-1 font-display text-[15px] font-semibold text-on-surface">Group details</h2>
        <span className="hidden sm:block">
          <Button variant="ghost" size="square-sm" aria-label="Close details" onClick={onClose}>
            <Icon name="close" size={16} />
          </Button>
        </span>
      </header>

      <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <Avatar name={group.name} size="lg" shape="squircle" />
        <h3 className="mt-1 font-display text-base font-semibold text-on-surface">{group.name}</h3>
        <p className="text-xs tabular-nums text-on-surface-muted">{memberLabel}</p>
      </div>

      <section>
        <SectionTitle>Search in conversation</SectionTitle>
        <SearchInput
          value={search.query}
          onChange={search.setQuery}
          maxLength={CHAT_LIMITS.SEARCH_MAX}
          placeholder="Search messages"
          label="Search messages in this conversation"
        />

        {search.active ? (
          <div className="mt-2" aria-live="polite">
            {search.error ? (
              <Notice>{search.error}</Notice>
            ) : search.loading ? (
              <p className="px-1 py-3 text-xs text-on-surface-muted">Searching…</p>
            ) : search.results?.length === 0 ? (
              <p className="px-1 py-3 text-xs text-on-surface-muted">No messages match “{search.query.trim()}”.</p>
            ) : (
              <ul className="space-y-1">
                {search.results?.map((message) => (
                  <li key={message.id}>
                    <button
                      type="button"
                      onClick={() => search.setNotLoadedId(onJumpTo(message.id) ? null : message.id)}
                      className="w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-container-high"
                    >
                      <span className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-on-surface">
                          {message.author.id === currentUserId ? "You" : message.author.name}
                        </span>
                        <TimeText iso={message.createdAt} format="relative" className="shrink-0 text-on-surface-muted" />
                      </span>
                      <span className="line-clamp-2 text-sm text-on-surface-muted">{message.body}</span>
                      {search.notLoadedId === message.id ? (
                        <span className="mt-1 block text-[11px] text-primary">Too old to show in the thread</span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </section>

      <section>
        <SectionTitle>{`Members · ${group.memberCount}`}</SectionTitle>
        {membersError ? (
          <Notice>{membersError}</Notice>
        ) : !members ? (
          <p className="px-1 text-xs text-on-surface-muted">Loading…</p>
        ) : (
          <ul className="space-y-1">
            {members.map((member) => (
              <li key={member.id}>
                <button
                  type="button"
                  onClick={() => onOpenProfile(member.id)}
                  className="-mx-2 flex w-[calc(100%+1rem)] text-left items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-container-high"
                >
                <Avatar name={member.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-on-surface">
                    {member.name}
                    {member.id === currentUserId ? <span className="text-on-surface-muted"> (you)</span> : null}
                  </span>
                  <span className="block text-xs text-on-surface-muted">
                    Joined <TimeText iso={member.joinedAt} format="relative" />
                  </span>
                </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      </div>

      <footer className="shrink-0 border-t border-hairline p-4">
        {confirmLeave ? (
          <div className="flex items-center gap-2" role="group" aria-label="Confirm leaving">
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">{`Leave ${group.name}?`}</p>
            <Button variant="ghost" size="sm" autoFocus onClick={() => setConfirmLeave(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={onLeave}>
              Leave
            </Button>
          </div>
        ) : (
          <Button variant="danger-soft" size="sm" block onClick={() => setConfirmLeave(true)}>
            <Icon name="door" size={16} />
            Leave group
          </Button>
        )}
      </footer>
    </div>
  );
}
