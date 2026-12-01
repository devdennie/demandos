"use client";

import Link from "next/link";

import { PlacePhoto } from "@/components/place-photo";
import { Badge, ClassBadge, ErrorBlock, LoadingBlock, NextStep, PageHeader } from "@/components/ui";
import { useResource } from "@/lib/api";
import { roiLabel, usd } from "@/lib/format";
import type { Campaign } from "@/lib/types";

export function CampaignsView() {
  const { status, data, error, reload } = useResource<Campaign[]>("/api/campaigns");

  if (status === "loading") return <LoadingBlock label="Loading campaigns…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "Campaigns could not be loaded."} onRetry={reload} />;
  }

  return (
    <div>
      <PageHeader
        kicker="03 · Campaigns"
        title="One gap, one brief."
        lede="Each campaign belongs to a single attraction and a single month. Launching it is simulated: the budget becomes spend, and only then can a booking be attributed."
      />

      {data.length === 0 ? (
        <div className="mt-10 border border-dashed border-[var(--line)] px-5 py-8">
          <p className="font-medium">No campaigns yet.</p>
          <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">
            Start from a gap, not from a blank ad account. Devil’s Pool in October is the clearest one on the board.
          </p>
          <Link href="/opportunities" className="mt-4 inline-block text-sm font-medium text-[var(--ink)] underline underline-offset-4">
            Review the gaps
          </Link>
        </div>
      ) : (
        <ul className="mt-10 border-b border-[var(--line)]">
          {data.map((campaign) => (
            <li key={campaign.id} className="border-t border-[var(--line)] py-6">
              <Link href={`/campaigns/${campaign.id}`} className="group grid items-center gap-5 sm:grid-cols-[220px_1fr]">
                <PlacePhoto
                  slug={campaign.attraction_slug}
                  label={campaign.place}
                  decorative
                  className="aspect-[16/10]"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ClassBadge classification={campaign.classification} />
                    <Badge tone={campaign.status === "launched" ? "live" : "draft"}>
                      {campaign.status === "launched" ? "Live · simulated" : "Draft"}
                    </Badge>
                    <span className="text-sm text-[var(--faint)]">{campaign.channel}</span>
                  </div>
                  <h2 className="font-serif mt-3 text-3xl leading-tight group-hover:text-white">{campaign.headline}</h2>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {campaign.attraction_name} · {campaign.period_label}
                  </p>
                  <p className="mt-3 border-t border-[var(--line)] pt-3 text-sm tabular-nums text-[var(--muted)]">
                    <span aria-hidden="true">→ </span>
                    Budget {usd(campaign.budget_usd)}
                    {campaign.status === "launched"
                      ? ` · spend ${usd(campaign.spend_usd)} · revenue ${usd(campaign.revenue_usd)} · ROI ${roiLabel(campaign.roi_pct)}`
                      : ""}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <NextStep href="/roi" label="Read the return" note="Spend against attributed revenue. One chart, last-click only." />
    </div>
  );
}
