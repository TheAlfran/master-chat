import type { ButtonHTMLAttributes } from "react";
import { getButtonStyles, type ButtonSize, type ButtonVariant } from "./button.hooks";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the parent's width. */
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  block = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const classes = [getButtonStyles(variant, size), block ? "w-full" : "", className]
    .filter(Boolean)
    .join(" ");

  return <button type={type} className={classes} {...props} />;
}
