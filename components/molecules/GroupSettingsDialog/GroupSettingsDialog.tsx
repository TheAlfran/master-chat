"use client";

import { Button } from "@/components/atoms/Button/Button";
import type { GroupActionKind } from "@/components/molecules/GroupActionsMenu/GroupActionsMenu";
import { Modal } from "@/components/molecules/Modal/Modal";
import { MUTE_OPTIONS, type MuteOption } from "@/lib/entities/chat.type";
import { useMuteChoice } from "./groupSettingsDialog.hooks";

type GroupSettingsDialogProps = {
  groupName: string;
  kind: GroupActionKind;
  /** `option` is set for "mute" only. */
  onConfirm: (option?: MuteOption) => void;
  onCancel: () => void;
};

const COPY: Record<GroupActionKind, { title: string; body: string; confirm: string }> = {
  mute: { title: "Mute notifications?", body: "You won't get notifications from {name}. Messages still arrive.", confirm: "Mute" },
  unmute: { title: "Unmute notifications?", body: "You'll get notifications from {name} again.", confirm: "Unmute" },
  archive: {
    title: "Archive this chat?",
    body: "{name} moves to Archived in your chat list. A new message brings it back. Only you see this.",
    confirm: "Archive",
  },
  unarchive: { title: "Unarchive this chat?", body: "{name} moves back to your chats.", confirm: "Unarchive" },
};

/** Confirms a ⋯ menu choice; for muting, also asks for how long. */
export function GroupSettingsDialog({ groupName, kind, onConfirm, onCancel }: GroupSettingsDialogProps) {
  const mute = useMuteChoice();
  const copy = COPY[kind];
  const [before, after] = copy.body.split("{name}");

  return (
    <Modal
      title={copy.title}
      icon={kind === "mute" ? "bell-off" : kind === "unmute" ? "bell" : "archive"}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => onConfirm(kind === "mute" ? mute.choice : undefined)}>
            {copy.confirm}
          </Button>
        </>
      }
    >
      <p className="text-sm text-on-surface-muted">
        {before}
        <strong className="font-semibold text-on-surface">{groupName}</strong>
        {after}
      </p>

      {kind === "mute" ? (
        <fieldset className="mt-4 space-y-1">
          <legend className="sr-only">Mute for</legend>
          {(Object.keys(MUTE_OPTIONS) as MuteOption[]).map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high has-[:checked]:bg-surface-container-high"
            >
              <input
                type="radio"
                name="mute-for"
                value={option}
                checked={mute.choice === option}
                onChange={() => mute.setChoice(option)}
                className="size-4 accent-primary"
              />
              {MUTE_OPTIONS[option].label}
            </label>
          ))}
        </fieldset>
      ) : null}
    </Modal>
  );
}
