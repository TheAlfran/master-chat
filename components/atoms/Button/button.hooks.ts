export type ButtonVariant = "primary" | "secondary" | "ghost" | "ghost-danger" | "danger-soft" | "danger" | "success" | "link";
export type ButtonSize = "xs" | "sm" | "md" | "icon" | "icon-sm" | "square" | "square-sm" | "square-xs" | "send" | "fab";

const base =
  "inline-flex items-center justify-center gap-2 font-medium transition duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:brightness-110",
  secondary: "bg-surface-container-high text-primary hover:bg-surface-container-highest",
  ghost: "bg-transparent text-on-surface-muted hover:bg-surface-container-high hover:text-on-surface",
  /** Quiet destructive action (unsend, Leave group): turns rose on hover. */
  "ghost-danger": "bg-transparent text-on-surface-muted hover:bg-destructive/10 hover:text-destructive",
  /** Destructive action that is always rose ("Leave group"). */
  "danger-soft": "bg-transparent text-destructive hover:bg-destructive/10",
  /** Destructive confirm (e.g. "Leave"). */
  danger: "bg-destructive text-white hover:brightness-110",
  success: "bg-tertiary text-on-primary hover:brightness-110",
  /** Text-only action inside dense UI (e.g. "Edited" under a message). */
  link: "bg-transparent text-on-surface-muted underline-offset-2 hover:text-primary hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  xs: "h-auto gap-1 px-1 rounded-md text-[11px]",
  sm: "h-9 px-4 rounded-xl text-sm",
  md: "h-11 px-6 rounded-2xl text-sm",
  icon: "size-10 rounded-full",
  "icon-sm": "size-8 rounded-full",
  /** Squircle icon buttons: header toggles (36px), header actions (32px), card menu trigger (24px). */
  square: "size-9 rounded-xl",
  "square-sm": "size-8 rounded-lg",
  "square-xs": "size-6 rounded-md",
  fab: "size-14 rounded-full shadow-lg shadow-primary/25",
  /** Composer send button. */
  send: "size-8 rounded-xl",
};

/** Class names for a button. Also use it to style links (`<a>`) like buttons. */
export function getButtonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}
