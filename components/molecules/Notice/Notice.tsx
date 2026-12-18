import type { ReactNode } from "react";

type NoticeProps = {
  tone?: "error" | "info";
  children: ReactNode;
  className?: string;
};

/** Inline message for errors and hints. Use it instead of ad-hoc coloured <p> tags. */
export function Notice({ tone = "error", children, className }: NoticeProps) {
  const toneClass =
    tone === "error" ? "bg-secondary-container text-secondary" : "bg-surface-container-high text-on-surface-muted";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={["rounded-xl px-4 py-3 text-sm", toneClass, className].filter(Boolean).join(" ")}>
      {children}
    </p>
  );
}
