import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

import { classLabel } from "@/lib/format";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const TONES = {
  deep: "bg-[var(--ink)] text-[var(--bg)] hover:bg-white",
  falls: "bg-[var(--ink)] text-[var(--bg)] hover:bg-white",
  ghost: "border border-[var(--line)] bg-transparent text-[var(--ink)] hover:bg-white/5",
} as const;

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-sm px-5 py-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

export function buttonClass(tone: keyof typeof TONES = "deep", className?: string): string {
  return cn(BUTTON, TONES[tone], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONES;
};

export function Button({ tone = "deep", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(tone, className)} {...props} />;
}

const BADGE = {
  gap: "bg-[var(--mist)] text-[#d7efe4]",
  hotspot: "bg-[var(--hot-soft)] text-[var(--hot)]",
  watch: "bg-[var(--watch-soft)] text-[var(--watch)]",
  steady: "bg-white/10 text-[var(--muted)]",
  neutral: "bg-white/10 text-[var(--muted)]",
  live: "bg-[var(--good-soft)] text-[var(--good)]",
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
    <span className={cn("inline-flex items-center px-2.5 py-1 text-[11px] font-medium tracking-wide", BADGE[tone])}>
      {children}
    </span>
  );
}

export function ClassBadge({ classification }: { classification: string }) {
  const tone = (["gap", "hotspot", "watch", "steady"] as const).find((item) => item === classification);
  return <Badge tone={tone ?? "neutral"}>{classLabel(classification)}</Badge>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--faint)]", className)}>
      {children}
    </p>
  );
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
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="tabular-nums font-medium">
          {value}
          {suffix}
          {note ? <span className="ml-2 font-normal text-[var(--faint)]">{note}</span> : null}
        </span>
      </div>
      <div className="h-1 overflow-hidden bg-white/15">
        <div className="h-full bg-[var(--ink)]" style={{ width: `${width}%` }} />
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
      <Eyebrow>{kicker}</Eyebrow>
      <h1 className="font-serif mt-3 text-5xl leading-[0.95] sm:text-6xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{lede}</p>
    </header>
  );
}

export function LoadingBlock({ label }: { label: string }) {
  return <p className="border border-dashed border-[var(--line)] px-5 py-10 text-[var(--muted)]">{label}</p>;
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border border-[var(--line)] bg-[var(--hot-soft)] px-5 py-6" role="alert">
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
      className="mt-16 flex items-center justify-between gap-4 border-t border-[var(--line)] pt-6 hover:text-white"
    >
      <span>
        <Eyebrow>Next</Eyebrow>
        <span className="font-serif mt-2 block text-4xl leading-none">{label}</span>
        <span className="mt-2 block text-sm text-[var(--muted)]">{note}</span>
      </span>
      <span aria-hidden="true" className="font-serif text-4xl">
        →
      </span>
    </Link>
  );
}

export function Panel({
  children,
  className,
  tone = "dark",
}: {
  children: ReactNode;
  className?: string;
  tone?: "dark" | "ledger";
}) {
  return (
    <section
      className={cn(
        "border p-5",
        tone === "ledger"
          ? "border-[var(--ledger-line)] bg-[var(--ledger)] text-[var(--ledger-ink)]"
          : "border-[var(--line)] bg-[var(--paper)]",
        className,
      )}
    >
      {children}
    </section>
  );
}
