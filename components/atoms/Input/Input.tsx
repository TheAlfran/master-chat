import type { InputHTMLAttributes } from "react";
import { getInputStyles, type InputVariant } from "./input.hooks";

type InputProps = InputHTMLAttributes<HTMLInputElement> & { variant?: InputVariant };

export function Input({ className, variant, ...props }: InputProps) {
  const base = getInputStyles(variant);
  return <input className={className ? `${base} ${className}` : base} {...props} />;
}
