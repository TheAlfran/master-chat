import type { InputHTMLAttributes } from "react";
import { getInputStyles } from "./input.hooks";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  const base = getInputStyles();
  return <input className={className ? `${base} ${className}` : base} {...props} />;
}
