"use client";

import Link from "next/link";

import { useResource } from "@/lib/api";
import { generatorLabel, roiLabel, usd } from "@/lib/format";
import type { Overview } from "@/lib/types";
import { Badge, Button, ErrorBlock, LoadingBlock, Panel } from "@/components/ui";

const FAILURES = [
  {
    title: "Generic ads",
    body: "July at the Falls does not need another brand campaign. The month is already full.",
  },
  {
    title: "Invisible gaps",
    body: "October at Devil’s Pool is being searched and not booked. The budget never sees it.",
  },
  {
    title: "No return",
    body: "When a guest does book, the spend is not sitting on that visit. The board cannot prove the dollar.",
  },
];

export function OverviewView() {
  const { status, data, error, reload } = useResource<Overview>("/api/overview");

  if (status === "loading") return <LoadingBlock label="Loading the Livingstone brief…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "The overview could not be loaded."} onRetry={reload} />;
  }

  const gap = data.top_gap;
  const hotspot = data.fullest_hotspot;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--copper)]">
        {data.destination.name} · Victoria Falls, {data.destination.country}
      </p>
      <h1 className="font-serif mt-3 max-w-3xl text-5xl leading-[0.98] sm:text-6xl">
        Stop guessing.
        <span className="block">Start converting.</span>
      </h1>
      <p className="font-serif mt-4 text-2xl text-[var(--falls-deep)]">
        Fill the gaps, not the hotspots.
      </p>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
        {data.destination.summary}
      </p>

      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {FAILURES.map((item) => (
          <Panel key={item.title}>
            <h2 className="font-serif text-xl">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.body}</p>
          </Panel>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Panel className="relative overflow-hidden">
          <div className="absolute top-0 left-0 h-full w-1.5 bg-[var(--falls)]" aria-hidden="true" />
          <div className="pl-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gap">Lead gap</Badge>
              <span className="text-sm text-[var(--muted)]">Where the next dollar should go</span>
            </div>
            {gap ? (
              <>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl leading-tight">{gap.attraction_name}</h2>
                    <p className="mt-1 text-[var(--muted)]">
                      {gap.place} · {gap.period_label}
                    </p>
                  </div>
                  <p className="font-serif text-5xl tabular-nums text-[var(--copper)]">{gap.score}</p>
                </div>
                <p className="mt-4 max-w-xl leading-relaxed">{gap.headline_reason}</p>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Search {gap.search_interest} · crowds {gap.crowd_level} · weather {gap.weather_score} ·{" "}
                  {gap.bookings} of {gap.capacity} booked
                </p>
                <Link href={`/campaigns/new?opportunity=${gap.key}`} className="mt-5 inline-block">
                  <Button>Build this campaign</Button>
                </Link>
              </>
            ) : (
              <p className="mt-4">No growth gap in the current ledger.</p>
            )}
          </div>
        </Panel>

        <Panel>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="hotspot">Leave this alone</Badge>
          </div>
          {hotspot ? (
            <>
              <h2 className="font-serif mt-4 text-2xl leading-tight">{hotspot.attraction_name}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{hotspot.period_label}</p>
              <p className="mt-4 text-sm leading-relaxed">{hotspot.headline_reason}</p>
              <p className="mt-3 text-sm text-[var(--muted)]">
                Saturation {hotspot.saturation}. Booking rate {hotspot.booking_rate}%. Crowd level{" "}
                {hotspot.crowd_level}.
              </p>
            </>
          ) : null}
        </Panel>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Signals" value={String(data.counts.signals)} />
        <Stat label="Growth gaps" value={String(data.counts.gaps)} />
        <Stat label="Hotspots" value={String(data.counts.hotspots)} />
        <Stat
          label="Attributed return"
          value={data.roi.spend > 0 ? roiLabel(data.roi.roi_pct) : usd(data.roi.revenue)}
        />
      </dl>

      <p className="mt-4 text-sm text-[var(--faint)]">
        {generatorLabel(data.generator.mode)}. {data.generator.note}
      </p>

      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["01", "Signals", "Search, crowds, weather, bookings.", "/signals"],
          ["02", "Opportunities", "A score you can recompute.", "/opportunities"],
          ["03", "Campaigns", "One gap, one brief, one pilot budget.", "/campaigns"],
          ["04", "Return", "Last-click bookings against that spend.", "/roi"],
        ].map(([step, title, note, href]) => (
          <li key={step}>
            <Link
              href={href}
              className="block h-full rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 hover:bg-[var(--paper-2)]"
            >
              <span className="text-xs font-medium tracking-[0.14em] text-[var(--copper)]">{step}</span>
              <span className="font-serif mt-2 block text-xl">{title}</span>
              <span className="mt-1 block text-sm text-[var(--muted)]">{note}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] px-4 py-3">
      <dt className="text-xs uppercase tracking-[0.12em] text-[var(--faint)]">{label}</dt>
      <dd className="font-serif mt-1 text-2xl tabular-nums">{value}</dd>
    </div>
  );
}
