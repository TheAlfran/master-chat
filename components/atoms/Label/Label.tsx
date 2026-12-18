import { getLabelStyles } from "./label.hooks";

interface LabelProps {
  children: React.ReactNode;
}

export function Label({ children }: LabelProps) {
  const className = getLabelStyles();

  return <span className={className}>{children}</span>;
}
