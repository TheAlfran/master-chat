"use client";

import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { Modal } from "@/components/molecules/Modal/Modal";
import { Notice } from "@/components/molecules/Notice/Notice";
import type { MessageVersion } from "@/lib/entities/chat.type";

type MessageHistoryDialogProps = {
  /** Oldest first, ending with the current text; undefined while loading. */
  versions: MessageVersion[] | undefined;
  error?: string | null;
  onClose: () => void;
};

/** Modal listing every version of an edited message, newest first. Escape or × closes it. */
export function MessageHistoryDialog({ versions, error, onClose }: MessageHistoryDialogProps) {
  const newestFirst = versions ? [...versions].reverse() : undefined;

  return (
    <Modal title="Edit history" icon="history" onClose={onClose}>
      {error ? (
        <Notice>{error}</Notice>
      ) : !newestFirst ? (
        <p className="py-6 text-center text-sm text-on-surface-muted">Loading…</p>
      ) : (
        <ol className="space-y-3">
          {newestFirst.map((version, index) => {
            const label = index === 0 ? "Current" : index === newestFirst.length - 1 ? "Original" : "Earlier";
            return (
              <li key={`${version.writtenAt}-${index}`} className="rounded-2xl bg-surface-container-low px-4 py-3">
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-on-surface-muted">
                  <span className={index === 0 ? "font-semibold text-primary" : "font-medium"}>{label}</span>
                  <TimeText iso={version.writtenAt} format="relative" />
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{version.body}</p>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
}
