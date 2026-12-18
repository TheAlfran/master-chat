"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { REACTIONS, type ReactionKey } from "@/lib/entities/chat.type";
import { useDropdown } from "@/components/molecules/Dropdown/dropdown.hooks";
import { countReactions } from "./messageReactions.hooks";

const LABELS: Record<ReactionKey, string> = {
  like: "Like",
  heart: "Love",
  haha: "Haha",
  silly: "Silly",
  wow: "Wow",
  pray: "Thanks",
};

type ReactionPickerProps = {
  /** The current user's reaction, shown as selected. */
  mine?: ReactionKey;
  onPick: (reaction: ReactionKey) => void;
  /** Which edge the popup lines up with (the bubble's side). */
  align?: "start" | "end";
};

/** Smiley button that opens a row of the six reactions above it. */
export function ReactionPicker({ mine, onPick, align = "start" }: ReactionPickerProps) {
  const picker = useDropdown<ReactionKey>(onPick);

  return (
    <div className="relative" onBlur={picker.onBlur} onKeyDown={picker.onKeyDown}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="React"
        title="React"
        aria-expanded={picker.open}
        onClick={picker.toggle}
      >
        <Icon name="smile" size={16} />
      </Button>

      {picker.open ? (
        <div
          role="menu"
          aria-label="Reactions"
          className={`absolute bottom-full z-10 mb-1 flex gap-0.5 rounded-full border border-hairline bg-surface-container-lowest p-1 shadow-bloom ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          {(Object.keys(REACTIONS) as ReactionKey[]).map((reaction) => (
            <Button
              key={reaction}
              role="menuitemradio"
              aria-checked={mine === reaction}
              aria-label={LABELS[reaction]}
              title={LABELS[reaction]}
              variant="ghost"
              size="icon-sm"
              className={`text-lg hover:scale-125 ${mine === reaction ? "bg-primary/15" : ""}`}
              onClick={() => picker.pick(reaction)}
            >
              {REACTIONS[reaction]}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ReactionPillsProps = {
  reactions: Record<string, ReactionKey>;
  mine?: ReactionKey;
  /** Clicking a pill toggles that reaction for the current user. Omit for read-only pills. */
  onToggle?: (reaction: ReactionKey) => void;
};

/** "❤️ 2 · 😂 1" under a message; the current user's reaction is highlighted. */
export function ReactionPills({ reactions, mine, onToggle }: ReactionPillsProps) {
  const counts = countReactions(reactions);
  if (counts.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {counts.map(({ reaction, count }) => (
        <button
          key={reaction}
          type="button"
          disabled={!onToggle}
          aria-pressed={mine === reaction}
          aria-label={`${LABELS[reaction]}: ${count}`}
          title={mine === reaction ? "Remove your reaction" : LABELS[reaction]}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            mine === reaction
              ? "border-primary/30 bg-primary/10"
              : "border-hairline bg-surface-container-lowest enabled:hover:bg-surface-container-high"
          }`}
          onClick={() => onToggle?.(reaction)}
        >
          <span>{REACTIONS[reaction]}</span>
          <span className="tabular-nums">{count}</span>
        </button>
      ))}
    </div>
  );
}
