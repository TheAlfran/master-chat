export type InputVariant = "default" | "pill";

const variants: Record<InputVariant, string> = {
  default: "rounded-xl border-hairline bg-surface-container-lowest px-3 py-2",
  pill: "rounded-full border-transparent bg-surface-container-high px-4 py-2.5",
};

export function getInputStyles(variant: InputVariant = "default") {
  return `w-full border text-sm text-on-surface outline-none transition placeholder:text-on-surface-faint focus:border-primary/50 focus:ring-4 focus:ring-primary/5 ${variants[variant]}`;
}
