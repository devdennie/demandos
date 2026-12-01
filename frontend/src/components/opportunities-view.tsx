"use client";

import Link from "next/link";

import { OpportunityCard } from "@/components/attraction-card";
import { PlacePhoto } from "@/components/place-photo";
import { buttonClass, ClassBadge, ErrorBlock, Eyebrow, LoadingBlock, Meter, PageHeader, Panel } from "@/components/ui";
import { useResource } from "@/lib/api";
import { categoryLabel, usd, weightLabel } from "@/lib/format";
import type { OpportunitiesResponse, Opportunity } from "@/lib/types";

export function OpportunitiesView() {
  const { status, data, error, reload } = useResource<OpportunitiesResponse>("/api/opportunities");

  if (status === "loading") return <LoadingBlock label="Scoring the year…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "Opportunities could not be loaded."} onRetry={reload} />;
  }

  const gaps = data.items.filter((item) => item.classification === "gap");
  const hotspots = data.items.filter((item) => item.classification === "hotspot");
  const rest = data.items.filter((item) => item.classification === "watch" || item.classification === "steady");

  return (
    <div>
      <PageHeader
        kicker="02 · Opportunities"
        title="Spend where the diary is open."
        lede="Gaps are ranked by a score you can recompute. Hotspots are listed apart, so a full month does not look like a success to be fed."
      />

      <Panel className="mt-8">
        <h2 className="font-serif text-3xl">How the score is built</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">{data.formula}</p>
        <p className="mt-3 text-sm">
          Weights {weightLabel(data.weights.intent_gap)} intent · {weightLabel(data.weights.experience_gap)} experience.
          Gap line {data.thresholds.gap}. Watch from {data.thresholds.watch}. Hotspot saturation{" "}
          {data.thresholds.hotspot_saturation}.
        </p>
      </Panel>

      <section className="mt-14">
        <Eyebrow>Spend list</Eyebrow>
        <h2 className="font-serif mt-3 text-4xl">Growth gaps · {gaps.length}</h2>
        <div className="mt-8 flex flex-col">
          {gaps.map((item, index) => (
            <GapRow key={item.key} item={item} rank={index + 1} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <Eyebrow>Off the spend list</Eyebrow>
        <h2 className="font-serif mt-3 text-4xl">Hotspots · do not add spend</h2>
        <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
          Saturation is already high. Another generic ad here buys queue time.
        </p>
        <div className="mt-8 grid gap-x-10 gap-y-14 md:grid-cols-2">
          {hotspots.map((item) => (
            <OpportunityCard key={item.key} item={item} href={null}>
              <p className="mt-4 text-sm leading-relaxed">{item.headline_reason}</p>
              <p className="mt-2 text-sm tabular-nums text-[var(--muted)]">
                Saturation {item.saturation} · booking rate {item.booking_rate}% · crowds {item.crowd_level}
              </p>
            </OpportunityCard>
          ))}
        </div>
      </section>

      <details className="mt-16 border border-[var(--line)] bg-[var(--paper)] p-5">
        <summary className="cursor-pointer font-medium">Watch list and steady months · {rest.length}</summary>
        <p className="mt-3 text-sm text-[var(--muted)]">
          A watch can take a small test. A steady month is in step and is not a campaign.
        </p>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {rest.map((item) => (
            <li key={item.key} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">
                  {item.attraction_name} · {item.period_label}
                </p>
                <p className="text-sm text-[var(--muted)]">{item.headline_reason}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-serif text-3xl tabular-nums">{item.score}</span>
                <ClassBadge classification={item.classification} />
                {item.classification === "watch" ? (
                  <Link href={`/campaigns/new?opportunity=${item.key}`} className={buttonClass("ghost")}>
                    Draft a test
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

function GapRow({ item, rank }: { item: Opportunity; rank: number }) {
  return (
    <article className="grid items-start gap-6 border-t border-[var(--line)] py-10 lg:grid-cols-2 lg:gap-10">
      <PlacePhoto slug={item.attraction_slug} label={item.place} className="aspect-[16/10]" decorative />
      <div>
        <Eyebrow>
          Gap {rank} · {categoryLabel(item.category)}
        </Eyebrow>
        <div className="mt-3 flex items-start justify-between gap-4">
          <h3 className="font-serif text-4xl leading-[0.95]">{item.attraction_name}</h3>
          <p className="text-right">
            <span className="font-serif block text-5xl leading-none tabular-nums">{item.score}</span>
            <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--faint)]">
              Score
            </span>
          </p>
        </div>
        <p className="mt-4 flex flex-wrap gap-x-3 border-t border-[var(--line)] pt-3 text-sm text-[var(--muted)]">
          <span aria-hidden="true">→</span>
          <span>
            {usd(item.typical_booking_usd)} typical · {item.place} · {item.period_label}
          </span>
        </p>
        <p className="mt-4 leading-relaxed">{item.headline_reason}</p>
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
        <details className="mt-4 border-t border-[var(--line)] pt-3">
          <summary className="cursor-pointer text-sm font-medium">Show the arithmetic</summary>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--muted)]">
            {item.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </details>
        <div className="mt-5">
          {item.campaign_id ? (
            <Link href={`/campaigns/${item.campaign_id}`} className={buttonClass("ghost")}>
              Open the campaign
            </Link>
          ) : (
            <Link href={`/campaigns/new?opportunity=${item.key}`} className={buttonClass()}>
              Build campaign
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
