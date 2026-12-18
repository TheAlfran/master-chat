type LogoProps = {
  /** Show the "Master Chat" wordmark next to the mark. */
  withText?: boolean;
  className?: string;
};

export function Logo({ withText = true, className }: LogoProps) {
  return (
    <span className={["inline-flex items-center gap-2.5", className].filter(Boolean).join(" ")}>
      <span className="btn-primary-gradient inline-flex size-9 items-center justify-center rounded-xl text-sm font-bold text-on-primary shadow-bloom">
        MC
      </span>
      {withText ? (
        <span className="font-display text-lg font-semibold tracking-tight text-on-surface">Master Chat</span>
      ) : null}
    </span>
  );
}
