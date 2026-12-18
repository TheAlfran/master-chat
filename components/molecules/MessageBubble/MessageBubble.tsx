import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { MessageActionsMenu } from "@/components/molecules/MessageActionsMenu/MessageActionsMenu";
import { ReactionPicker, ReactionPills } from "@/components/molecules/MessageReactions/MessageReactions";
import type { ChatMessageView, ReactionKey } from "@/lib/entities/chat.type";

type MessageBubbleProps = {
  message: ChatMessageView;
  own: boolean;
  /** First message of a cluster from the same author: sender name above, wider gap. */
  showAuthor: boolean;
  /** Last message of a cluster: avatar beside it (incoming) and time under it. */
  showTime: boolean;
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
};

/** Corner shape by position in a cluster, so a run of bubbles reads as one block. */
function bubbleRadius(own: boolean, first: boolean, last: boolean): string {
  if (first && last) return "rounded-2xl";
  if (own) return first ? "rounded-2xl rounded-br-md" : last ? "rounded-2xl rounded-tr-md" : "rounded-2xl rounded-r-md";
  return first ? "rounded-2xl rounded-bl-md" : last ? "rounded-2xl rounded-tl-md" : "rounded-2xl rounded-l-md";
}

export function MessageBubble({
  message,
  own,
  showAuthor,
  showTime,
  editing = false,
  onEdit,
  onUnsend,
  onShowHistory,
  myReaction,
  onReact,
}: MessageBubbleProps) {
  const unsent = Boolean(message.deletedAt);
  const edited = Boolean(message.editedAt) && !unsent;
  const canEdit = own && !unsent;
  const canReact = !unsent && Boolean(onReact);
  const radius = bubbleRadius(own, showAuthor, showTime);
  // Incoming rows leave room for the 28px avatar column (w-7 + gap-2).
  const indent = own ? "" : "pl-9";

  return (
    <div id={`message-${message.id}`} className={`scroll-mt-4 ${showAuthor ? "mt-5 first:mt-0" : "mt-1"}`}>
      {showAuthor && !own ? (
        <p className={`${indent} mb-1 text-xs font-medium text-on-surface-muted`}>{message.author.name}</p>
      ) : null}

      <div className={`flex items-end gap-2 ${own ? "justify-end" : "justify-start"}`}>
        {!own ? (
          <div className="w-7 shrink-0">{showTime ? <Avatar name={message.author.name} size="xs" /> : null}</div>
        ) : null}

        <div
          className={`group/message flex min-w-0 max-w-[85%] items-center gap-1 sm:max-w-[75%] ${own ? "flex-row-reverse" : ""}`}
        >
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
                editing ? "ring-2 ring-primary/40 ring-offset-2 ring-offset-(--part-bg)" : ""
              }`}
            >
              {message.body}
            </p>
          )}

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
        <div className={`${indent} flex ${own ? "justify-end" : "justify-start"}`}>
          <ReactionPills reactions={message.reactions} mine={myReaction} onToggle={onReact} />
        </div>
      ) : null}

      {showTime || edited ? (
        <div
          className={`${indent} mt-1 flex items-center gap-1.5 text-[11px] text-on-surface-faint ${own ? "justify-end" : "justify-start"}`}
        >
          {edited && onShowHistory ? (
            <Button variant="link" size="xs" onClick={onShowHistory} title="Show edit history">
              Edited
            </Button>
          ) : edited ? (
            <span>Edited</span>
          ) : null}
          {showTime ? <TimeText iso={message.createdAt} /> : null}
        </div>
      ) : null}
    </div>
  );
}
