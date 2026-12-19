export type AvatarSize = "2xs" | "xs" | "sm" | "md" | "lg" | "xl";
/** `circle` for people, `squircle` for groups. */
export type AvatarShape = "circle" | "squircle";

const tones = [
  "bg-primary text-on-primary",
  "bg-primary-container text-on-primary",
  "bg-secondary text-on-secondary",
  "bg-tertiary text-on-primary",
  "bg-secondary-container text-secondary",
  "bg-surface-container-highest text-primary",
];

const sizes: Record<AvatarSize, string> = {
  "2xs": "size-4 text-[7px]",
  xs: "size-7 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-24 text-3xl",
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Same name → same colour, so people and groups are recognisable at a glance. */
export function getAvatarStyles(name: string, size: AvatarSize = "md", shape: AvatarShape = "circle") {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const tone = tones[hash % tones.length];
  const radius = shape === "squircle" ? "rounded-xl" : "rounded-full";
  return `inline-flex shrink-0 select-none items-center justify-center font-display font-semibold ${radius} ${tone} ${sizes[size]}`;
}
