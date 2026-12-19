"use client";

import { type ReactNode, useId } from "react";
import { Button } from "@/components/atoms/Button/Button";
import { Icon, type IconName } from "@/components/atoms/Icon/Icon";
import { useModalDialog } from "./modal.hooks";

type ModalProps = {
  title: string;
  icon?: IconName;
  /** Escape, the backdrop, × and Cancel buttons all end up here. Unmount the modal to close it. */
  onClose: () => void;
  children: ReactNode;
  /** Buttons along the bottom, e.g. Cancel + Confirm. */
  footer?: ReactNode;
  /** No title bar or padding: `children` draw their own header. The title stays for screen readers. */
  bare?: boolean;
  /** Fill the screen below sm (phones), like a page. */
  fullScreenMobile?: boolean;
};

/** Centered modal on the native `<dialog>`: render it to open it, unmount it to close it. */
export function Modal({ title, icon, onClose, children, footer, bare = false, fullScreenMobile = false }: ModalProps) {
  const dialogRef = useModalDialog();
  const titleId = useId();

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby={titleId}
      className={`m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-hairline bg-surface-container-lowest p-0 text-on-surface shadow-bloom backdrop:bg-zinc-950/25 backdrop:backdrop-blur-[1px] ${
        bare ? "overflow-hidden" : ""
      } ${
        fullScreenMobile
          ? "max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0"
          : ""
      }`}
    >
      {bare ? (
        <>
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
          {children}
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 px-5 pb-2 pt-4">
            {icon ? <Icon name={icon} size={18} className="text-primary" /> : null}
            <h2 id={titleId} className="flex-1 font-display text-base font-semibold">
              {title}
            </h2>
            <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
              <Icon name="close" size={16} />
            </Button>
          </div>

          <div className="max-h-[60vh] overflow-y-auto px-5 pb-5">{children}</div>

          {footer ? <div className="flex justify-end gap-2 px-5 pb-5">{footer}</div> : null}
        </>
      )}
    </dialog>
  );
}
