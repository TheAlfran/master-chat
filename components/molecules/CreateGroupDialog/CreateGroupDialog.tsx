"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/atoms/Button/Button";
import { Input } from "@/components/atoms/Input/Input";
import { Modal } from "@/components/molecules/Modal/Modal";
import { CHAT_LIMITS } from "@/lib/entities/chat.type";

type CreateGroupDialogProps = {
  /** Resolve `true` on success; the dialog then closes. */
  onCreate: (name: string) => Promise<boolean>;
  onClose: () => void;
};

/** "New group" modal: a name field with Cancel / Create. */
export function CreateGroupDialog({ onCreate, onClose }: CreateGroupDialogProps) {
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || pending) return;
    setPending(true);
    const created = await onCreate(name);
    setPending(false);
    if (created) onClose();
  }

  return (
    <Modal title="New group" icon="users" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          autoFocus
          value={name}
          maxLength={CHAT_LIMITS.GROUP_NAME_MAX}
          placeholder="Group name"
          aria-label="Group name"
          onChange={(event) => setName(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!name.trim() || pending}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}
