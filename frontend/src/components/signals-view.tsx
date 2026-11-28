"use client";

import { useMemo, useState } from "react";

import { useResource } from "@/lib/api";
import { categoryLabel, when } from "@/lib/format";
import type { Signal, SignalsResponse } from "@/lib/types";
import { ErrorBlock, LoadingBlock, Meter, NextStep, PageHeader, Panel } from "@/components/ui";

const FEEDS = [
  {
    title: "Search index",
    body: "Relative interest, 0 to 100, in the shape of a trends index. Simulated.",
  },
  {
    title: "Crowd sensors",
    body: "On-site occupancy, 0 to 100. Simulated.",
  },
  {
    title: "Weather suitability",
    body: "How favourable conditions are for this visit, not a sunshine score. Rain lifts the museum and suppresses the rhino walk. Simulated.",
  },
  {
    title: "Booking ledger",
    body: "Confirmed bookings against a monthly capacity. Simulated.",
  },
];

function reading(signal: Signal): string {
  const intent = signal.search_interest - signal.booking_rate;
  const experience = signal.weather_score - signal.crowd_level;
  const saturation = (signal.crowd_level + signal.booking_rate) / 2;
  if (saturation >= 75) return "Busy. Bookings and crowds are both high.";
  if (intent >= 25 && intent >= experience) return "Search is ahead of bookings.";
  if (experience >= 25) return "Quiet, despite good conditions.";
  return "Broadly in step.";
}

export function SignalsView() {
  const { status, data, error, reload } = useResource<SignalsResponse>("/api/signals");
  const [period, setPeriod] = useState("all");
  const [attraction, setAttraction] = useState("all");

  const visible = useMemo(() => {
    if (!data) return [];
    return data.signals.filter((signal) => {
      if (period !== "all" && signal.period_key !== period) return false;
      if (attraction !== "all" && signal.attraction_slug !== attraction) return false;
      return true;
    });
  }, [data, period, attraction]);

  if (status === "loading") return <LoadingBlock label="Loading ingested signals…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "Signals could not be loaded."} onRetry={reload} />;
  }

  const season = data.periods.find((item) => item.key === period);

  return (
    <div>
      <PageHeader
        kicker="01 · Signals"
        title="What Livingstone can actually see."
        lede="Four simulated feeds, one row per attraction per month. Nothing here is a live sensor or a live booking system. The disagreement between the columns is the point."
      />

      <p className="mt-4 text-sm text-[var(--faint)]">
        {data.source_name} · {data.signals.length} readings · {data.attractions.length} attractions ·{" "}
        {data.periods.length} months · ingested {when(data.seeded_at)} UTC
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEEDS.map((feed) => (
          <Panel key={feed.title} className="p-4">
            <h2 className="font-medium">{feed.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{feed.body}</p>
          </Panel>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="text-sm">
          <span className="mb-1 block text-[var(--muted)]">Month</span>
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 sm:w-56"
          >
            <option value="all">All months</option>
            {data.periods.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-[var(--muted)]">Attraction</span>
          <select
            value={attraction}
            onChange={(event) => setAttraction(event.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 sm:w-72"
          >
            <option value="all">All attractions</option>
            {data.attractions.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-[var(--muted)] sm:pb-2">
          Showing {visible.length} of {data.signals.length}
        </p>
      </div>

      {season ? <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">{season.season_note}</p> : null}

      <div className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {visible.map((signal) => (
          <article
            key={`${signal.attraction_slug}-${signal.period_key}`}
            className="grid gap-4 py-5 md:grid-cols-[240px_1fr]"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--faint)]">
                {signal.period_label}
              </p>
              <h2 className="font-serif mt-1 text-xl leading-tight">{signal.attraction_name}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {signal.place} · {categoryLabel(signal.category)}
              </p>
            </div>
            <div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Meter label="Search interest" value={signal.search_interest} />
                <Meter label="Crowd level" value={signal.crowd_level} />
                <Meter label="Weather suitability" value={signal.weather_score} />
                <Meter
                  label="Booking rate"
                  value={signal.booking_rate}
                  suffix="%"
                  note={`${signal.bookings} of ${signal.capacity}`}
                />
              </div>
              <p className="mt-3 text-sm text-[var(--muted)]">Reading: {reading(signal)}</p>
            </div>
          </article>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 text-[var(--muted)]">No readings match those filters.</p>
      ) : null}

      <NextStep
        href="/opportunities"
        label="Score the gaps"
        note="The same readings, ranked. Hotspots are kept off the spend list."
      />
    </div>
  );
}
