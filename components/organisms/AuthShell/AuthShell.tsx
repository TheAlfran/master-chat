import type { CSSProperties, ReactNode } from "react";
import { Logo } from "@/components/atoms/Logo/Logo";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  /** Line under the form, e.g. a link to the other auth page. */
  footer?: ReactNode;
};

/** Decorative chat preview on the brand panel. */
const PREVIEW = [
  { own: false, name: "Design team", text: "Mockups are up — take a look 👀" },
  { own: true, text: "Love the new layout. Shipping tonight?" },
  { own: false, name: "Product", text: "Yes! Merging after review 🚀" },
];

// Re-maps the shared text token so Logo's wordmark reads on the dark panel.
const onDark = { "--on-surface": "#ffffff" } as CSSProperties;

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[1.1fr_1fr]">
      <aside
        style={onDark}
        className="relative hidden overflow-hidden bg-[#071a18] p-12 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 size-[28rem] rounded-full bg-primary-container/50 blur-3xl" />
          <div className="absolute -bottom-32 right-0 size-[24rem] rounded-full bg-secondary/40 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/4%)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/4%)_1px,transparent_1px)] bg-[size:48px_48px]" />
        </div>

        <Logo className="relative" />

        <ul aria-hidden className="relative mx-auto w-full max-w-md space-y-3">
          {PREVIEW.map((m) => (
            <li key={m.text} className={m.own ? "flex justify-end" : "flex"}>
              <div
                className={[
                  "max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-lg backdrop-blur-md",
                  m.own
                    ? "rounded-br-md bg-white text-zinc-900"
                    : "rounded-bl-md border border-white/10 bg-white/10 text-white",
                ].join(" ")}
              >
                {m.name ? <p className="mb-0.5 text-xs font-semibold text-teal-300">{m.name}</p> : null}
                {m.text}
              </div>
            </li>
          ))}
        </ul>

        <div className="relative">
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight">
            Every group,
            <br />
            <span className="bg-gradient-to-r from-teal-300 to-amber-300 bg-clip-text text-transparent">
              perfectly in sync.
            </span>
          </h2>
          <p className="mt-3 max-w-sm text-sm text-white/60">
            Real-time messages, reactions and typing — all in one calm place.
          </p>
        </div>
      </aside>

      <div className="flex flex-col px-6 py-10 sm:px-12">
        <Logo className="lg:hidden" />
        <main className="m-auto w-full max-w-sm py-10">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-on-surface">{title}</h1>
            <p className="mt-2 text-sm text-on-surface-muted">{description}</p>
          </div>
          {children}
          {footer ? (
            <p className="mt-8 border-t border-hairline pt-6 text-center text-sm text-on-surface-muted">{footer}</p>
          ) : null}
        </main>
      </div>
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
