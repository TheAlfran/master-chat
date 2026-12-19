"use client";

import { useMemo } from "react";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { MessageComposer } from "@/components/molecules/MessageComposer/MessageComposer";
import { MessageHistoryDialog } from "@/components/molecules/MessageHistoryDialog/MessageHistoryDialog";
import { Notice } from "@/components/molecules/Notice/Notice";
import { TypingIndicator } from "@/components/molecules/TypingIndicator/TypingIndicator";
import { MessageBubble, type MessageStatus } from "@/components/molecules/MessageBubble/MessageBubble";
import type {
  ChatGroupSummary,
  ChatMessageView,
  MessageVersion,
  PendingMessage,
  ReactionKey,
  ReadRow,
  TypingUser,
} from "@/lib/entities/chat.type";
import { deliveryStatus, seenByMessage, toThreadRows, useStickToBottom } from "./chatThread.hooks";

type ChatThreadProps = {
  group: ChatGroupSummary;
  messages: ChatMessageView[] | undefined;
  currentUserId: string;
  error: string | null;
  /** Opens the chat list drawer (below lg). */
  onOpenSidebar: () => void;
  onJoin: () => void;
  /** Open or close the details column (members, search, leave). */
  onToggleInfo?: () => void;
  infoOpen?: boolean;
  onSend: (body: string) => Promise<boolean>;
  /** Composer text changed (for the typing indicator). */
  onTyping?: (value: string) => void;
  /** Other members typing right now. */
  typingUsers?: TypingUser[];
  /** How far the other members have read: "Seen" avatars under messages. */
  reads?: readonly ReadRow[];
  /** Messages this tab is still sending, shown after the thread as "Sending…". */
  pending?: PendingMessage[];
  /** Opens a message author's profile. */
  onOpenProfile?: (userId: string) => void;
  /** The own message being edited in the composer, if any. */
  editingMessage?: ChatMessageView | null;
  onStartEdit?: (messageId: string) => void;
  onCancelEdit?: () => void;
  onSaveEdit?: (body: string) => Promise<boolean>;
  onUnsend?: (messageId: string) => void;
  /** Toggle the current user's reaction on a message. */
  onReact?: (messageId: string, reaction: ReactionKey) => void;
  /** Open edit-history dialog: versions undefined while loading. */
  history?: { messageId: string; versions?: MessageVersion[]; error?: string } | null;
  onShowHistory?: (messageId: string) => void;
  onCloseHistory?: () => void;
  /** Older messages exist and can be loaded on scroll up. */
  hasOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
};

export function ChatThread({
  group,
  messages,
  currentUserId,
  error,
  onOpenSidebar,
  onJoin,
  onToggleInfo,
  infoOpen = false,
  onSend,
  onTyping,
  typingUsers = [],
  reads,
  pending,
  onOpenProfile,
  editingMessage = null,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onUnsend,
  onReact,
  history = null,
  onShowHistory,
  onCloseHistory,
  hasOlder = false,
  loadingOlder = false,
  onLoadOlder,
}: ChatThreadProps) {
  // Drafts render as your own messages after the real ones; memoized so polls and receipts don't rebuild the thread.
  const thread = useMemo(() => {
    if (!messages) return undefined;
    const drafts: ChatMessageView[] = (pending ?? []).map((draft) => ({
      ...draft,
      groupId: group.id,
      editedAt: null,
      deletedAt: null,
      updatedAt: draft.createdAt,
      reactions: {},
      author: { id: currentUserId, name: "" },
    }));
    return [...messages, ...drafts];
  }, [messages, pending, group.id, currentUserId]);
  const pendingIds = useMemo(() => new Set(pending?.map((draft) => draft.id)), [pending]);
  const rows = useMemo(() => (thread ? toThreadRows(thread) : []), [thread]);
  const { containerRef, onScroll } = useStickToBottom(thread, hasOlder ? onLoadOlder : undefined);
  // A message unsent (here or elsewhere) while being edited can't be saved any more.
  const editing = editingMessage && !editingMessage.deletedAt ? editingMessage : null;
  const seenBy = useMemo(() => (messages ? seenByMessage(messages, reads) : null), [messages, reads]);
  const newest = thread?.at(-1);
  /** "Sending…" on drafts; Sent / Delivered only under your newest message, until someone sees it. */
  function statusOf(message: ChatMessageView): MessageStatus | undefined {
    if (pendingIds.has(message.id)) return "sending";
    if (message !== newest || message.author.id !== currentUserId || message.deletedAt || seenBy?.has(message.id)) return undefined;
    return deliveryStatus(message, reads);
  }
  const memberLabel = `${group.memberCount} ${group.memberCount === 1 ? "member" : "members"}`;

  return (
    <section data-part="chat" className="flex h-full min-w-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-hairline px-3 sm:px-4">
        <Button variant="ghost" size="square" className="lg:hidden" aria-label="Back to chats" onClick={onOpenSidebar}>
          <Icon name="back" size={18} />
        </Button>
        <Avatar name={group.name} shape="squircle" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[15px] font-semibold text-on-surface">{group.name}</h2>
          <p className="truncate text-xs tabular-nums text-on-surface-muted">
            {memberLabel}
            {group.mutedUntil ? " · Muted" : null}
          </p>
        </div>
        {group.isMember && onToggleInfo ? (
          <Button
            variant="ghost"
            size="square"
            aria-label="Group details"
            title="Group details"
            aria-pressed={infoOpen}
            className={infoOpen ? "bg-surface-container-high text-on-surface" : undefined}
            onClick={onToggleInfo}
          >
            <Icon name="info" size={18} />
          </Button>
        ) : null}
      </header>

      {!group.isMember ? (
        <>
        {error ? <Notice className="m-4">{error}</Notice> : null}
        <EmptyState
          icon="users"
          title={`Join ${group.name}`}
          description={`${memberLabel}. Join to read the conversation and send messages.`}
          action={<Button onClick={onJoin}>Join group</Button>}
        />
        </>
      ) : (
        <>
          <div ref={containerRef} onScroll={onScroll} className="flex-1 overflow-y-auto">
            {thread === undefined ? (
              <p className="py-10 text-center text-sm text-on-surface-muted">Loading messages…</p>
            ) : thread.length === 0 ? (
              <EmptyState icon="chat" title="No messages yet" description="Say hello to start the conversation." />
            ) : (
              <div className="w-full px-3 py-5 sm:px-4">
                <p className="pb-5 text-center text-xs text-on-surface-faint" aria-live="polite">
                  {loadingOlder ? "Loading older messages…" : hasOlder ? "\u00a0" : `This is the start of ${group.name}.`}
                </p>
                {rows.map(({ message, showAuthor, lastInRun }) => {
                  const status = statusOf(message);
                  const sending = status === "sending";
                  return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    own={message.author.id === currentUserId}
                    showAuthor={showAuthor}
                    lastInRun={lastInRun}
                    editing={editing?.id === message.id}
                    onEdit={onStartEdit && !sending ? () => onStartEdit(message.id) : undefined}
                    onUnsend={onUnsend && !sending ? () => onUnsend(message.id) : undefined}
                    onShowHistory={onShowHistory ? () => onShowHistory(message.id) : undefined}
                    myReaction={message.reactions[currentUserId]}
                    onReact={onReact && !sending ? (reaction) => onReact(message.id, reaction) : undefined}
                    seenBy={seenBy?.get(message.id)}
                    status={status}
                    onOpenProfile={onOpenProfile ? () => onOpenProfile(message.author.id) : undefined}
                  />
                  );
                })}
              </div>
            )}
          </div>

          <div className="w-full space-y-1.5 px-3 pb-4 pt-2 sm:px-4 sm:pb-5">
            <TypingIndicator users={typingUsers} />
            {error ? <Notice>{error}</Notice> : null}
            {editing && onSaveEdit ? (
              <MessageComposer
                key={`edit-${editing.id}`}
                mode="edit"
                initialValue={editing.body}
                placeholder="Edit message"
                onSend={onSaveEdit}
                onCancel={onCancelEdit}
              />
            ) : null}
            {/* Hidden, not unmounted, while editing: keeps the unsent draft. */}
            <div className={editing ? "hidden" : undefined}>
              <MessageComposer placeholder={`Message ${group.name}`} onSend={onSend} onTyping={onTyping} />
            </div>
          </div>

          {history && onCloseHistory ? (
            <MessageHistoryDialog
              key={history.messageId}
              versions={history.versions}
              error={history.error}
              onClose={onCloseHistory}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
