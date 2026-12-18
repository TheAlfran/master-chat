"use client";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { MessageBubble } from "@/components/molecules/MessageBubble/MessageBubble";
import { MessageComposer } from "@/components/molecules/MessageComposer/MessageComposer";
import { MessageHistoryDialog } from "@/components/molecules/MessageHistoryDialog/MessageHistoryDialog";
import { Notice } from "@/components/molecules/Notice/Notice";
import { TypingIndicator } from "@/components/molecules/TypingIndicator/TypingIndicator";
import type { ChatGroupSummary, ChatMessageView, MessageVersion, ReactionKey, TypingUser } from "@/lib/entities/chat.type";
import { toThreadRows, useStickToBottom } from "./chatThread.hooks";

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
  const { containerRef, onScroll } = useStickToBottom(messages, hasOlder ? onLoadOlder : undefined);
  // A message unsent (here or elsewhere) while being edited can't be saved any more.
  const editing = editingMessage && !editingMessage.deletedAt ? editingMessage : null;
  const memberLabel = `${group.memberCount} ${group.memberCount === 1 ? "member" : "members"}`;

  return (
    <section data-part="chat" className="flex h-full min-w-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-hairline px-3 sm:px-4">
        <Button variant="ghost" size="square" className="lg:hidden" aria-label="Open chats" onClick={onOpenSidebar}>
          <Icon name="menu" size={18} />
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
            {messages === undefined ? (
              <p className="py-10 text-center text-sm text-on-surface-muted">Loading messages…</p>
            ) : messages.length === 0 ? (
              <EmptyState icon="chat" title="No messages yet" description="Say hello to start the conversation." />
            ) : (
              <div className="w-full px-3 py-5 sm:px-4">
                <p className="pb-5 text-center text-xs text-on-surface-faint" aria-live="polite">
                  {loadingOlder ? "Loading older messages…" : hasOlder ? "\u00a0" : `This is the start of ${group.name}.`}
                </p>
                {toThreadRows(messages).map(({ message, showAuthor, showTime }) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    own={message.author.id === currentUserId}
                    showAuthor={showAuthor}
                    showTime={showTime}
                    editing={editing?.id === message.id}
                    onEdit={onStartEdit ? () => onStartEdit(message.id) : undefined}
                    onUnsend={onUnsend ? () => onUnsend(message.id) : undefined}
                    onShowHistory={onShowHistory ? () => onShowHistory(message.id) : undefined}
                    myReaction={message.reactions[currentUserId]}
                    onReact={onReact ? (reaction) => onReact(message.id, reaction) : undefined}
                  />
                ))}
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
