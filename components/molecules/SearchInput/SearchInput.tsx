import { Icon } from "@/components/atoms/Icon/Icon";
import { Input } from "@/components/atoms/Input/Input";
import type { InputVariant } from "@/components/atoms/Input/input.hooks";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible name when the placeholder alone isn't specific enough. */
  label?: string;
  maxLength?: number;
  /** `pill`: the rounded grey field of the chat list. */
  variant?: InputVariant;
};

/** Text field with a leading magnifier. */
export function SearchInput({ value, onChange, placeholder, label, maxLength, variant = "default" }: SearchInputProps) {
  return (
    <div className="relative">
      <Icon
        name="search"
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-muted"
      />
      <Input
        type="search"
        variant={variant}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="pl-10"
      />
    </div>
  );
}
