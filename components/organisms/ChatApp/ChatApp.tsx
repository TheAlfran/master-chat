"use client";

import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";
import { ChatInfoPanel } from "@/components/organisms/ChatInfoPanel/ChatInfoPanel";
import { ChatSidebar } from "@/components/organisms/ChatSidebar/ChatSidebar";
import { ChatThread } from "@/components/organisms/ChatThread/ChatThread";
import { ProfileDialog } from "@/components/organisms/ProfileDialog/ProfileDialog";
import type { ChatGroupSummary, LiveMessageRow, ReadRow, TypingRow } from "@/lib/entities/chat.type";
import { useChatApp, useTypingUsers } from "./chatApp.hooks";
import { LiveQuery, RealtimeRoot } from "./LiveQuery";

type ChatAppProps = {
  user: { id: string; name: string; email: string };
  initialGroups: ChatGroupSummary[];
  initialGroupId: string | null;
  initialError?: string | null;
  /** Neon Realtime URL; null keeps the chat on polling. */
  realtimeUrl?: string | null;
};

export function ChatApp(props: ChatAppProps) {
  return (
    <RealtimeRoot url={props.realtimeUrl ?? null}>
      <ChatAppView {...props} />
    </RealtimeRoot>
  );
}

function ChatAppView({ user, initialGroups, initialGroupId, initialError = null, realtimeUrl = null }: ChatAppProps) {
  const chat = useChatApp({ initialGroups, initialGroupId, initialError, realtime: Boolean(realtimeUrl) });
  const live = chat.activeLive;
  const typingUsers = useTypingUsers(chat.activeTypingRows, live?.skewMs ?? 0);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-surface">
      {/* Sidebar: a column from lg (1024px); below that a full-screen chat list that takes turns with the thread (like Messenger). */}
      <div
        className={`${chat.sidebarOpen ? "fixed inset-0 z-40 flex" : "hidden"} lg:static lg:z-auto lg:flex lg:w-80 lg:shrink-0`}
      >
        <div className="flex h-full w-full flex-col lg:border-r lg:border-hairline">
        <ChatSidebar
          contacts={chat.contacts}
          onArchive={chat.archiveGroup}
          onOpenProfile={chat.openProfile}
          onMute={chat.muteGroup}
          user={user}
          groups={chat.groups}
          activeGroupId={chat.activeGroup?.id ?? null}
          error={chat.sidebarError}
          onSelect={chat.selectGroup}
          onCreate={chat.createGroup}
        />
        </div>
      </div>

      {chat.activeGroup && live ? (
        <>
          <LiveQuery<LiveMessageRow>
            key={live.messages.queryFingerprint}
            groupId={chat.activeGroup.id}
            kind="messages"
            query={live.messages}
            onRows={chat.applyLiveRows}
            onError={chat.fallBackToPolling}
          />
          {live.typing ? (
            <LiveQuery<TypingRow>
              key={live.typing.queryFingerprint}
              groupId={chat.activeGroup.id}
              kind="typing"
              query={live.typing}
              onRows={chat.applyTypingRows}
            />
          ) : null}
          {live.reads ? (
            <LiveQuery<ReadRow>
              key={live.reads.queryFingerprint}
              groupId={chat.activeGroup.id}
              kind="reads"
              query={live.reads}
              onRows={chat.applyReadRows}
            />
          ) : null}
        </>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col">
        {chat.activeGroup ? (
          <ChatThread
            group={chat.activeGroup}
            messages={chat.activeMessages}
            currentUserId={user.id}
            error={chat.threadError}
            onOpenSidebar={chat.openSidebar}
            onJoin={chat.joinGroup}
            onToggleInfo={chat.toggleInfo}
            infoOpen={chat.infoVisible}
            onSend={chat.sendMessage}
            onTyping={chat.notifyTyping}
            typingUsers={live ? typingUsers : []}
            reads={chat.activeReadRows}
            pending={chat.activePending}
            onOpenProfile={chat.openProfile}
            editingMessage={chat.editingMessage}
            onStartEdit={chat.startEdit}
            onCancelEdit={chat.cancelEdit}
            onSaveEdit={chat.saveEdit}
            onUnsend={chat.unsendMessage}
            onReact={(messageId, reaction) => chat.reactToMessage(messageId, reaction, user.id)}
            history={chat.history}
            onShowHistory={chat.openHistory}
            onCloseHistory={chat.closeHistory}
            hasOlder={chat.hasOlder}
            loadingOlder={chat.loadingOlder}
            onLoadOlder={chat.loadOlderMessages}
          />
        ) : (
          <div data-part="chat" className="flex h-full flex-col">
            <EmptyState
              icon="chat"
              title="Pick a conversation"
              description="Choose a group from your chats, or start a new one with the compose button."
            />
          </div>
        )}
      </main>

      {chat.activeGroup?.isMember ? (
        // Details: a column from xl (1280px); below that a right slide-over over a dimmed backdrop.
        <div
          className={`${chat.infoClass} fixed inset-0 z-40 justify-end bg-zinc-950/25 backdrop-blur-[1px] xl:static xl:z-auto xl:bg-transparent xl:backdrop-blur-none`}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close details"
            onClick={chat.closeInfo}
            className="flex-1 xl:hidden"
          />
        <aside
          aria-label="Conversation details"
          data-part="details"
          className="flex h-full w-full shrink-0 flex-col sm:w-80 sm:border-l sm:border-hairline"
        >
          <ChatInfoPanel
            key={chat.activeGroup.id}
            group={chat.activeGroup}
            currentUserId={user.id}
            onJumpTo={chat.jumpToMessage}
            onLeave={chat.leaveGroup}
            onClose={chat.closeInfo}
            onOpenProfile={chat.openProfile}
          />
        </aside>
        </div>
      ) : null}

      {chat.profileId ? (
        <ProfileDialog
          key={chat.profileId}
          userId={chat.profileId}
          onClose={chat.closeProfile}
          onOpenGroup={chat.openGroupFromProfile}
        />
      ) : null}
    </div>
  );
}
