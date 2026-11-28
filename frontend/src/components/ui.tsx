import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

import { classLabel } from "@/lib/format";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const TONES = {
  deep: "bg-[var(--deep)] text-[var(--paper)] hover:bg-[var(--deep-2)]",
  falls: "bg-[var(--falls)] text-white hover:bg-[var(--falls-deep)]",
  ghost:
    "border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-2)]",
} as const;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONES;
};

export function Button({ tone = "deep", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

const BADGE = {
  gap: "bg-[var(--mist)] text-[var(--falls-deep)]",
  hotspot: "bg-[var(--hot-soft)] text-[var(--hot)]",
  watch: "bg-[var(--watch-soft)] text-[var(--watch)]",
  steady: "bg-[var(--paper-2)] text-[var(--muted)]",
  neutral: "bg-[var(--paper-2)] text-[var(--muted)]",
  live: "bg-[var(--good-soft)] text-[var(--falls-deep)]",
  draft: "bg-[var(--copper-soft)] text-[var(--copper)]",
} as const;

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof BADGE;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        BADGE[tone],
      )}
    >
      {children}
    </span>
  );
}

export function ClassBadge({ classification }: { classification: string }) {
  const tone = (["gap", "hotspot", "watch", "steady"] as const).find(
    (item) => item === classification,
  );
  return <Badge tone={tone ?? "neutral"}>{classLabel(classification)}</Badge>;
}

export function Meter({
  label,
  value,
  suffix = "",
  note,
}: {
  label: string;
  value: number;
  suffix?: string;
  note?: string;
}) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="tabular-nums font-medium">
          {value}
          {suffix}
          {note ? <span className="ml-2 font-normal text-[var(--faint)]">{note}</span> : null}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--paper-2)]">
        <div className="h-full rounded-full bg-[var(--deep)]" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  lede,
}: {
  kicker: string;
  title: string;
  lede: string;
}) {
  return (
    <header className="max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--copper)]">{kicker}</p>
      <h1 className="font-serif mt-2 text-4xl leading-[1.05] text-[var(--ink)] sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">{lede}</p>
    </header>
  );
}

export function LoadingBlock({ label }: { label: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)] px-5 py-8 text-[var(--muted)]">
      {label}
    </p>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--hot-soft)] px-5 py-6" role="alert">
      <p className="font-medium text-[var(--hot)]">This screen could not load.</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">{message}</p>
      {onRetry ? (
        <Button className="mt-4" tone="deep" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function NextStep({ href, label, note }: { href: string; label: string; note: string }) {
  return (
    <Link
      href={href}
      className="mt-12 flex items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--paper)] px-5 py-4 transition-colors hover:bg-[var(--paper-2)]"
    >
      <span>
        <span className="block text-xs font-medium uppercase tracking-[0.14em] text-[var(--faint)]">
          Next
        </span>
        <span className="font-serif mt-1 block text-2xl">{label}</span>
        <span className="mt-1 block text-sm text-[var(--muted)]">{note}</span>
      </span>
      <span aria-hidden="true" className="text-2xl text-[var(--copper)]">
        →
      </span>
    </Link>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5", className)}>
      {children}
    </section>
  );
}
