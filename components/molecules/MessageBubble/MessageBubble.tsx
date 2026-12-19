"use client";

import { useState } from "react";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { MessageActionsMenu } from "@/components/molecules/MessageActionsMenu/MessageActionsMenu";
import { ReactionPicker, ReactionPills } from "@/components/molecules/MessageReactions/MessageReactions";
import { SeenBy } from "@/components/molecules/SeenBy/SeenBy";
import type { ChatMessageView, ReactionKey, SeenUser } from "@/lib/entities/chat.type";

export type MessageStatus = "sending" | "sent" | "delivered";

const STATUS_LABEL: Record<MessageStatus, string> = { sending: "Sending…", sent: "Sent", delivered: "Delivered" };

type MessageBubbleProps = {
  message: ChatMessageView;
  own: boolean;
  /** First message of a cluster from the same author: sender name above, wider gap. */
  showAuthor: boolean;
  /** Last message of a cluster: avatar beside it (incoming) and the rounder bottom corner. */
  lastInRun: boolean;
  /** This bubble is the one being edited in the composer. */
  editing?: boolean;
  /** Own messages only: Edit and Unsend in a ••• menu, shown on hover/focus (always on touch screens). */
  onEdit?: () => void;
  onUnsend?: () => void;
  /** Opens the edit history; shown as "Edited" on edited messages. */
  onShowHistory?: () => void;
  /** The current user's reaction to this message, if any. */
  myReaction?: ReactionKey;
  /** Toggle a reaction (same one again removes it). Omit to hide reacting. */
  onReact?: (reaction: ReactionKey) => void;
  /** Members whose newest seen message is this one ("Seen" avatars under it). */
  seenBy?: SeenUser[];
  /** Your newest message before anyone sees it: "Sending…", "Sent" or "Delivered" under it. */
  status?: MessageStatus;
  /** Opens the author's profile from their name or avatar (incoming messages). */
  onOpenProfile?: () => void;
};

/** Corner shape by position in a cluster, so a run of bubbles reads as one block. */
function bubbleRadius(own: boolean, first: boolean, last: boolean): string {
  if (first && last) return "rounded-2xl";
  if (own) return first ? "rounded-2xl rounded-br-md" : last ? "rounded-2xl rounded-tr-md" : "rounded-2xl rounded-r-md";
  return first ? "rounded-2xl rounded-bl-md" : last ? "rounded-2xl rounded-tl-md" : "rounded-2xl rounded-l-md";
}

/**
 * One chat message. Its time is a tooltip on hover where there is a mouse, and a line above
 * the message after a tap on touch screens (like Messenger).
 */
export function MessageBubble({
  message,
  own,
  showAuthor,
  lastInRun,
  editing = false,
  onEdit,
  onUnsend,
  onShowHistory,
  myReaction,
  onReact,
  seenBy = [],
  status,
  onOpenProfile,
}: MessageBubbleProps) {
  const [timeShown, setTimeShown] = useState(false);
  const unsent = Boolean(message.deletedAt);
  const edited = Boolean(message.editedAt) && !unsent;
  const canEdit = own && !unsent;
  const canReact = !unsent && Boolean(onReact);
  const radius = bubbleRadius(own, showAuthor, lastInRun);
  // Incoming rows leave room for the 28px avatar column (w-7 + gap-2).
  const indent = own ? "" : "pl-9";
  const align = own ? "justify-end" : "justify-start";

  return (
    <div id={`message-${message.id}`} className={`scroll-mt-4 ${showAuthor ? "mt-5 first:mt-0" : "mt-1"}`}>
      {timeShown ? (
        <p className="mb-2 mt-3 text-center text-[11px] text-on-surface-faint [@media(hover:hover)]:hidden">
          <TimeText iso={message.createdAt} format="message" />
        </p>
      ) : null}

      {showAuthor && !own ? (
        <p className={`${indent} mb-1 text-xs font-medium text-on-surface-muted`}>
          <button type="button" onClick={onOpenProfile} disabled={!onOpenProfile} className="enabled:hover:text-on-surface enabled:hover:underline">
            {message.author.name}
          </button>
        </p>
      ) : null}

      <div className={`flex items-end gap-2 ${align}`}>
        {!own ? (
          <div className="w-7 shrink-0">{lastInRun ? (
              <button
                type="button"
                onClick={onOpenProfile}
                disabled={!onOpenProfile}
                aria-label={`${message.author.name}'s profile`}
                className="block rounded-full"
              >
                <Avatar name={message.author.name} size="xs" />
              </button>
            ) : null}</div>
        ) : null}

        <div
          className={`group/message flex min-w-0 max-w-[85%] items-center gap-1 sm:max-w-[75%] ${own ? "flex-row-reverse" : ""}`}
        >
          {/* Tap toggles the time on touch screens; with a mouse, hovering shows the tooltip instead. */}
          <div className="group/bubble relative min-w-0" onClick={() => setTimeShown((shown) => !shown)}>
            {unsent ? (
              <p
                data-bubble
                className={`${radius} border border-dashed border-on-surface-faint/50 bg-surface-container-low/70 px-3.5 py-2 text-[14px] italic leading-relaxed text-on-surface-faint`}
              >
                {own ? "You unsent a message" : `${message.author.name} unsent a message`}
              </p>
            ) : (
              <p
                data-bubble
                className={`${radius} ${own ? "bubble-own" : "bubble-other"} min-w-0 whitespace-pre-wrap break-words px-3.5 py-2 text-[14px] leading-relaxed transition ${
                  status === "sending" ? "opacity-60" : ""
                } ${editing ? "ring-2 ring-primary/40 ring-offset-2 ring-offset-(--part-bg)" : ""}`}
              >
                {message.body}
              </p>
            )}
            <TimeText
              iso={message.createdAt}
              format="message"
              className={`pointer-events-none absolute bottom-full z-10 mb-1.5 hidden whitespace-nowrap rounded-lg bg-zinc-900/90 px-2 py-1 text-[11px] text-white shadow-lg [@media(hover:hover)]:group-hover/bubble:block ${
                own ? "right-0" : "left-0"
              }`}
            />
          </div>

          {canEdit || canReact ? (
            <div
              className={`flex shrink-0 opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100 has-[[aria-expanded=true]]:opacity-100 [@media(hover:none)]:opacity-100 ${own ? "flex-row-reverse" : ""}`}
            >
              {canReact && onReact ? (
                <ReactionPicker mine={myReaction} onPick={onReact} align={own ? "end" : "start"} />
              ) : null}
              {canEdit && (onEdit || onUnsend) ? (
                <MessageActionsMenu onEdit={onEdit} onUnsend={onUnsend} align={own ? "end" : "start"} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {!unsent ? (
        <div className={`${indent} flex ${align}`}>
          <ReactionPills reactions={message.reactions} mine={myReaction} onToggle={onReact} />
        </div>
      ) : null}

      {edited || status ? (
        <div className={`${indent} mt-1 flex items-center gap-1.5 text-[11px] text-on-surface-faint ${align}`}>
          {edited && onShowHistory ? (
            <Button variant="link" size="xs" onClick={onShowHistory} title="Show edit history">
              Edited
            </Button>
          ) : edited ? (
            <span>Edited</span>
          ) : null}
          {edited && status ? <span aria-hidden="true">·</span> : null}
          {status ? <span aria-live="polite">{STATUS_LABEL[status]}</span> : null}
        </div>
      ) : null}

      <SeenBy users={seenBy} />
    </div>
  );
}
