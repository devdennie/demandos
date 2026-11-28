"use client";

import Link from "next/link";

import { useResource } from "@/lib/api";
import { categoryLabel, weightLabel } from "@/lib/format";
import type { OpportunitiesResponse, Opportunity } from "@/lib/types";
import { Button, ClassBadge, ErrorBlock, LoadingBlock, Meter, PageHeader, Panel } from "@/components/ui";

export function OpportunitiesView() {
  const { status, data, error, reload } = useResource<OpportunitiesResponse>("/api/opportunities");

  if (status === "loading") return <LoadingBlock label="Scoring the year…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "Opportunities could not be loaded."} onRetry={reload} />;
  }

  const gaps = data.items.filter((item) => item.classification === "gap");
  const hotspots = data.items.filter((item) => item.classification === "hotspot");
  const rest = data.items.filter(
    (item) => item.classification === "watch" || item.classification === "steady",
  );

  return (
    <div>
      <PageHeader
        kicker="02 · Opportunities"
        title="Spend where the diary is open."
        lede="Gaps are ranked by a score you can recompute. Hotspots are listed apart, so a full month does not look like a success to be fed."
      />

      <Panel className="mt-8">
        <h2 className="font-serif text-2xl">How the score is built</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">{data.formula}</p>
        <p className="mt-3 text-sm">
          Weights {weightLabel(data.weights.intent_gap)} intent · {weightLabel(data.weights.experience_gap)}{" "}
          experience. Gap line {data.thresholds.gap}. Watch from {data.thresholds.watch}. Hotspot saturation{" "}
          {data.thresholds.hotspot_saturation}.
        </p>
      </Panel>

      <section className="mt-10">
        <h2 className="font-serif text-3xl">Growth gaps · {gaps.length}</h2>
        <div className="mt-4 flex flex-col gap-4">
          {gaps.map((item, index) => (
            <GapCard key={item.key} item={item} rank={index + 1} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-3xl">Hotspots · do not add spend</h2>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
          Saturation is already high. Another generic ad here buys queue time.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {hotspots.map((item) => (
            <Panel key={item.key} className="bg-[var(--hot-soft)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl leading-tight">{item.attraction_name}</h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">{item.period_label}</p>
                </div>
                <ClassBadge classification="hotspot" />
              </div>
              <p className="mt-3 text-sm leading-relaxed">{item.headline_reason}</p>
              <p className="mt-2 text-sm tabular-nums text-[var(--muted)]">
                Saturation {item.saturation} · booking rate {item.booking_rate}% · crowds {item.crowd_level}
              </p>
            </Panel>
          ))}
        </div>
      </section>

      <details className="mt-12 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
        <summary className="cursor-pointer font-medium">Watch list and steady months · {rest.length}</summary>
        <p className="mt-3 text-sm text-[var(--muted)]">
          A watch can take a small test. A steady month is in step and is not a campaign.
        </p>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {rest.map((item) => (
            <li key={item.key} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">
                  {item.attraction_name} · {item.period_label}
                </p>
                <p className="text-sm text-[var(--muted)]">{item.headline_reason}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-serif text-2xl tabular-nums">{item.score}</span>
                <ClassBadge classification={item.classification} />
                {item.classification === "watch" ? (
                  <Link href={`/campaigns/new?opportunity=${item.key}`}>
                    <Button tone="ghost">Draft a test</Button>
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function GapCard({ item, rank }: { item: Opportunity; rank: number }) {
  return (
    <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--copper)]">
            Gap {rank} · {categoryLabel(item.category)}
          </p>
          <h3 className="font-serif mt-1 text-2xl leading-tight">{item.attraction_name}</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {item.place} · {item.period_label}
          </p>
        </div>
        <p className="font-serif text-5xl tabular-nums text-[var(--copper)]">{item.score}</p>
      </div>
      <p className="mt-4 max-w-2xl leading-relaxed">{item.headline_reason}</p>
      <p className="mt-2 text-sm text-[var(--faint)]">{item.season_note}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Meter
          label="Intent gap"
          value={item.intent_gap}
          note={`contributes ${item.intent_contribution.toFixed(1)}`}
        />
        <Meter
          label="Experience gap"
          value={item.experience_gap}
          note={`contributes ${item.experience_contribution.toFixed(1)}`}
        />
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium">Show the arithmetic</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--muted)]">
          {item.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </details>
      <div className="mt-5">
        {item.campaign_id ? (
          <Link href={`/campaigns/${item.campaign_id}`}>
            <Button tone="ghost">Open the campaign</Button>
          </Link>
        ) : (
          <Link href={`/campaigns/new?opportunity=${item.key}`}>
            <Button>Build campaign</Button>
          </Link>
        )}
      </div>
    </article>
  );
}
