import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--faint)]">Missing</p>
      <h1 className="font-serif mt-3 text-5xl leading-[0.95]">That page is not on the board.</h1>
      <p className="mt-4 text-[var(--muted)]">
        The demo lives on the overview, the signals, the gaps, the campaigns, and the return.
      </p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-[var(--ink)] underline underline-offset-4">
        Back to the overview
      </Link>
    </div>
  );
}
