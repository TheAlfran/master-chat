import type { ReactNode } from "react";
import { Logo } from "@/components/atoms/Logo/Logo";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  /** Line under the card, e.g. a link to the other auth page. */
  footer?: ReactNode;
};

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-5 py-12">
      <Logo className="mb-8" />
      <main className="w-full max-w-sm rounded-3xl bg-surface-container-lowest p-8 shadow-bloom">
        <div className="mb-7">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-on-surface">{title}</h1>
          <p className="mt-1.5 text-sm text-on-surface-muted">{description}</p>
        </div>
        {children}
      </main>
      {footer ? <p className="mt-6 text-sm text-on-surface-muted">{footer}</p> : null}
    </div>
  );
}

export function AuthShellFallback({ title }: { title: string }) {
  return (
    <AuthShell title={title} description="Loading…">
      <div className="h-48" />
    </AuthShell>
  );
}
