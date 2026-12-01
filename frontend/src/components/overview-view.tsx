"use client";

import Link from "next/link";

import { OpportunityCard } from "@/components/attraction-card";
import { PlacePhoto } from "@/components/place-photo";
import { buttonClass, ErrorBlock, Eyebrow, LoadingBlock } from "@/components/ui";
import { useResource } from "@/lib/api";
import { generatorLabel, roiLabel, usd } from "@/lib/format";
import { POSTCARDS } from "@/lib/places";
import { attractionStories } from "@/lib/stories";
import type { OpportunitiesResponse, Opportunity, Overview } from "@/lib/types";

const COLUMNS = [
  {
    index: "01",
    title: "The open day",
    body: "October at Devil’s Pool is searched and barely booked. That is the visit a generic Falls ad never buys.",
  },
  {
    index: "02",
    title: "The full house",
    body: "August on the rainforest walk already queues. DemandOS will not draft spend for a hotspot.",
  },
  {
    index: "03",
    title: "The attributed dollar",
    body: "When a simulated guest books, the amount sits on the campaign that asked for that week.",
  },
];

const PATH = [
  ["01", "Signals", "Search, crowds, weather, bookings.", "/signals"],
  ["02", "Opportunities", "A score you can recompute.", "/opportunities"],
  ["03", "Campaigns", "One gap, one brief, one pilot budget.", "/campaigns"],
  ["04", "Return", "Last-click bookings against that spend.", "/roi"],
] as const;

export function OverviewView() {
  const overview = useResource<Overview>("/api/overview");
  const board = useResource<OpportunitiesResponse>("/api/opportunities");

  if (overview.status === "loading" || board.status === "loading") {
    return <LoadingBlock label="Loading the Livingstone brief…" />;
  }
  if (overview.status === "error" || !overview.data) {
    return (
      <ErrorBlock
        message={overview.error ?? "The overview could not be loaded."}
        onRetry={() => {
          overview.reload();
          board.reload();
        }}
      />
    );
  }

  const data = overview.data;
  const gap = data.top_gap;
  const hotspot = data.fullest_hotspot;
  const stories = board.data
    ? attractionStories(board.data.items)
    : [gap, hotspot].filter((item): item is Opportunity => item !== null);

  return (
    <div>
      <Eyebrow>
        {data.destination.name} · Victoria Falls, {data.destination.country}
      </Eyebrow>
      <h1 className="font-serif mt-4 max-w-3xl text-5xl leading-[0.92] sm:text-7xl">
        Stop guessing.
        <span className="block">Start converting.</span>
      </h1>
      <p className="font-serif mt-4 text-2xl text-[var(--falls-deep)] sm:text-3xl">
        Fill the gaps, not the hotspots.
      </p>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{data.destination.summary}</p>
      <p className="mt-4 text-sm text-[var(--faint)]">
        {data.counts.signals} signals · {data.counts.gaps} growth gaps · {data.counts.hotspots} hotspots · return{" "}
        {data.roi.spend > 0 ? roiLabel(data.roi.roi_pct) : usd(data.roi.revenue)}
      </p>

      <section className="mt-14">
        <div className="max-w-2xl">
          <Eyebrow>Places on the ledger</Eyebrow>
          <p className="mt-3 text-[var(--muted)]">
            {gap
              ? `The lead card is ${gap.attraction_name} in ${gap.period_label}, score ${gap.score}.`
              : "No growth gap in the current ledger."}{" "}
            {hotspot
              ? `The next card is ${hotspot.attraction_name} in ${hotspot.period_label}, a hotspot.`
              : null}
          </p>
        </div>
        {board.status === "error" ? (
          <p className="mt-4 text-sm text-[var(--hot)]" role="alert">
            {board.error ?? "The place grid could not be loaded."} The lead gap and the fullest hotspot are still below.
          </p>
        ) : null}
        <div className="mt-10 grid gap-x-10 gap-y-16 md:grid-cols-2">
          {stories.map((item, index) => (
            <OpportunityCard key={item.key} item={item} priority={index < 2} />
          ))}
        </div>
      </section>

      {gap ? <Featured gap={gap} hotspot={hotspot} /> : null}

      <section className="mt-20 border-t border-[var(--line)] pt-12">
        <Eyebrow>The path</Eyebrow>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PATH.map(([step, title, note, href]) => (
            <li key={step}>
              <Link href={href} className="group block">
                <span className="text-[11px] font-medium tracking-[0.18em] text-[var(--faint)]">{step}</span>
                <span className="font-serif mt-2 block text-3xl leading-none group-hover:text-white">{title}</span>
                <span className="mt-2 block text-sm leading-relaxed text-[var(--muted)]">{note}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 border-t border-[var(--line)] pt-14">
        <Eyebrow>Less of the full month</Eyebrow>
        <h2 className="font-serif mt-4 max-w-3xl text-5xl leading-[0.95] sm:text-6xl">
          Not another full month.
          <span className="block">A different week on the ledger.</span>
        </h2>
        <div className="mt-12 grid gap-10 md:grid-cols-3">
          {COLUMNS.map((column) => (
            <div key={column.index}>
              <p className="text-[11px] font-medium tracking-[0.18em] text-[var(--faint)]">{column.index}</p>
              <h3 className="font-serif mt-2 text-3xl leading-none">{column.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{column.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20 border-t border-[var(--line)] pt-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>Postcards from the Zambezi</Eyebrow>
            <h2 className="font-serif mt-3 text-4xl leading-[0.95] sm:text-5xl">
              The smoke, the river, the village.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">
            Livingstone, beside Mosi-oa-Tunya. The ledger is what a viewpoint queue never shows.
          </p>
        </div>
        <div className="mt-8 flex gap-3 overflow-x-auto pb-2">
          {POSTCARDS.map((card) => (
            <PlacePhoto
              key={card.slug}
              slug={card.slug}
              label={card.label}
              className="aspect-[16/10] w-[78%] shrink-0 sm:w-[46%] lg:w-[31%]"
            />
          ))}
        </div>
      </section>

      <p className="mt-12 text-sm text-[var(--faint)]">
        {generatorLabel(data.generator.mode)}. {data.generator.note}
      </p>
    </div>
  );
}

function Featured({ gap, hotspot }: { gap: Opportunity; hotspot: Opportunity | null }) {
  const href = gap.campaign_id
    ? `/campaigns/${gap.campaign_id}`
    : `/campaigns/new?opportunity=${encodeURIComponent(gap.key)}`;
  const rows = [
    { label: gap.period_label, value: "Season", body: gap.season_note },
    {
      label: "Capacity",
      value: `${gap.bookings} of ${gap.capacity}`,
      body: `Booking rate ${gap.booking_rate}%. A typical party of ${gap.typical_party} is ${usd(gap.typical_booking_usd)}.`,
    },
    {
      label: "Show the arithmetic",
      value: String(gap.score),
      body: gap.reasons.join(" "),
    },
    {
      label: "Saturation",
      value: String(gap.saturation),
      body: `A hotspot starts at 75. This period sits at ${gap.saturation}, so it stays on the spend list.`,
    },
  ];

  return (
    <section className="mt-20 grid items-start gap-8 border-t border-[var(--line)] pt-14 lg:grid-cols-2 lg:gap-12">
      <PlacePhoto
        slug={gap.attraction_slug}
        label={gap.place}
        imageClassName="object-[center_64%] lg:object-[center_48%]"
        className="aspect-[16/10] lg:aspect-[4/5]"
      />
      <div>
        <Eyebrow>
          Lead gap / {gap.period_label} / score {gap.score}
        </Eyebrow>
        <div className="mt-3 flex items-end justify-between gap-4">
          <h2 className="font-serif text-5xl leading-[0.95] sm:text-6xl">{gap.attraction_name}</h2>
          <p className="font-serif text-6xl leading-none tabular-nums sm:text-7xl">{gap.score}</p>
        </div>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-[var(--muted)]">{gap.headline_reason}</p>
        <dl className="mt-6 grid grid-cols-2 gap-px bg-[var(--line)]">
          <Reading label="Search" value={gap.search_interest} />
          <Reading label="Crowds" value={gap.crowd_level} />
          <Reading label="Weather" value={gap.weather_score} />
          <Reading
            label="Booked"
            value={`${gap.booking_rate}%`}
            note={`${gap.bookings} of ${gap.capacity}`}
          />
        </dl>
        <div className="mt-2">
          {rows.map((row) => (
            <details key={row.label} className="group border-b border-[var(--line)]">
              <summary className="flex cursor-pointer items-baseline justify-between gap-4 py-3 text-sm">
                <span>{row.label}</span>
                <span className="flex items-center gap-3 text-[var(--faint)]">
                  <span className="tabular-nums">{row.value}</span>
                  <span className="transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-[var(--muted)]">{row.body}</p>
            </details>
          ))}
        </div>
        <Link href={href} className={buttonClass("deep", "mt-6 w-full sm:w-auto")}>
          {gap.campaign_id ? "Open the campaign" : "Build this campaign"}
        </Link>
        <p className="mt-3 text-xs leading-relaxed text-[var(--faint)]">
          Launch is simulated. No ad account is called.
        </p>
        {hotspot ? (
          <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">
            <span className="text-[var(--hot)]">
              {hotspot.attraction_name} in {hotspot.period_label} is a hotspot, saturation {hotspot.saturation}.
            </span>{" "}
            It stays off the spend list.{" "}
            <Link href="/opportunities" className="text-[var(--ink)] underline underline-offset-4">
              See the hotspots
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Reading({
  label,
  value,
  note,
}: {
  label: string;
  value: string | number;
  note?: string;
}) {
  return (
    <div className="bg-[var(--bg)] px-4 py-4">
      <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--faint)]">{label}</dt>
      <dd className="font-serif mt-2 text-4xl leading-none tabular-nums">{value}</dd>
      {note ? <p className="mt-2 text-xs text-[var(--muted)]">{note}</p> : null}
    </div>
  );
}
