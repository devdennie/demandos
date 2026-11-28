import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--copper)]">Missing</p>
      <h1 className="font-serif mt-2 text-4xl">That page is not on the board.</h1>
      <p className="mt-4 text-[var(--muted)]">
        The demo lives on the overview, the signals, the gaps, the campaigns, and the return.
      </p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-[var(--copper)]">
        Back to the overview
      </Link>
    </div>
  );
}
