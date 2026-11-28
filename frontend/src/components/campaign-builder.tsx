"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button, ClassBadge, ErrorBlock, LoadingBlock, Meter, PageHeader, Panel } from "@/components/ui";
import { api, useResource } from "@/lib/api";
import { usd } from "@/lib/format";
import type { CampaignDetail, Opportunity } from "@/lib/types";

export function CampaignBuilder() {
  const params = useSearchParams();
  const router = useRouter();
  const key = params.get("opportunity");
  const path = key ? `/api/opportunities/${encodeURIComponent(key)}` : null;
  const { status, data, error, reload } = useResource<Opportunity>(path);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!key) {
    return (
      <ErrorBlock message="Choose a gap first. Campaigns are built from an opportunity, not from a blank ad account." />
    );
  }
  if (status === "loading") return <LoadingBlock label="Loading the gap…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "That opportunity could not be loaded."} onRetry={reload} />;
  }

  const blocked = data.classification === "hotspot" || data.classification === "steady";

  async function generate() {
    if (!data) return;
    setPending(true);
    setActionError(null);
    try {
      const campaign = await api<CampaignDetail>("/api/campaigns", {
        method: "POST",
        body: JSON.stringify({ opportunity_key: data.key }),
      });
      router.push(`/campaigns/${campaign.id}`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "The brief could not be written.");
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        kicker="03 · Campaign"
        title={data.attraction_name}
        lede={`${data.place} · ${data.period_label}. ${data.headline_reason}`}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <ClassBadge classification={data.classification} />
        <span className="font-serif text-3xl tabular-nums text-[var(--copper)]">{data.score}</span>
        <span className="text-sm text-[var(--muted)]">
          Typical booking {usd(data.typical_booking_usd)} · party of {data.typical_party}
        </span>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Meter label="Intent gap" value={data.intent_gap} />
        <Meter label="Experience gap" value={data.experience_gap} />
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">{data.season_note}</p>

      <Panel className="mt-6">
        {data.campaign_id ? (
          <>
            <p>This gap already has a campaign.</p>
            <Button className="mt-4" onClick={() => router.push(`/campaigns/${data.campaign_id}`)}>
              Open the campaign
            </Button>
          </>
        ) : blocked ? (
          <p>{data.headline_reason} DemandOS will not draft spend for it.</p>
        ) : (
          <>
            <p>
              {data.classification === "watch"
                ? "This is a watch, not the first dollar. You can still draft a small test."
                : "Generate a brief for this gap only: audience, channel, copy, offer, and a pilot budget."}
            </p>
            <p className="mt-2 text-sm text-[var(--faint)]">
              With no API key, the template generator writes it. The same gap always produces the same brief.
            </p>
            {actionError ? (
              <p className="mt-3 text-sm text-[var(--hot)]" role="alert">
                {actionError}
              </p>
            ) : null}
            <Button className="mt-4" onClick={generate} disabled={pending}>
              {pending ? "Writing the brief…" : "Generate campaign"}
            </Button>
          </>
        )}
      </Panel>
    </div>
  );
}
