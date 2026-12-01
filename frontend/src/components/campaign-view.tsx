"use client";

import Link from "next/link";
import { useState } from "react";

import { AdProof } from "@/components/ad-proof";
import { PlacePhoto } from "@/components/place-photo";
import { Badge, Button, buttonClass, ClassBadge, ErrorBlock, Eyebrow, LoadingBlock, Panel } from "@/components/ui";
import { api, useResource } from "@/lib/api";
import { generatorLabel, roiLabel, usd } from "@/lib/format";
import type { CampaignDetail } from "@/lib/types";

export function CampaignView({ id }: { id: string }) {
  const numeric = Number(id);
  const path = Number.isInteger(numeric) && numeric > 0 ? `/api/campaigns/${numeric}` : null;
  const { status, data, error, reload } = useResource<CampaignDetail>(path);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!path) return <ErrorBlock message="That campaign id is not valid." />;
  if (status === "loading") return <LoadingBlock label="Opening the brief…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "The campaign could not be loaded."} onRetry={reload} />;
  }

  async function launch() {
    setPending(true);
    setActionError(null);
    try {
      await api(`/api/campaigns/${numeric}/launch`, { method: "POST" });
      reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Launch failed.");
    } finally {
      setPending(false);
    }
  }

  const launched = data.status === "launched";

  return (
    <div>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <PlacePhoto
          slug={data.attraction_slug}
          label={data.place}
          priority
          className="aspect-[16/10] lg:aspect-[4/5]"
          imageClassName={data.attraction_slug === "devils-pool" ? "object-[center_64%] lg:object-[center_48%]" : undefined}
        />
        <div>
          <Eyebrow>03 · Campaign</Eyebrow>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ClassBadge classification={data.classification} />
            <Badge tone={launched ? "live" : "draft"}>{launched ? "Live · simulated" : "Draft"}</Badge>
            <span className="text-sm text-[var(--muted)]">Score {data.score}</span>
          </div>
          <h1 className="font-serif mt-3 text-5xl leading-[0.95]">{data.attraction_name}</h1>
          <p className="mt-3 text-lg text-[var(--muted)]">
            {data.place} · {data.period_label}
          </p>
          <p className="mt-3 max-w-xl text-[var(--muted)]">{data.headline_reason}</p>

          <div className="mt-6">
            <AdProof campaign={data} />
          </div>

          {actionError ? (
            <p className="mt-4 text-sm text-[var(--hot)]" role="alert">
              {actionError}
            </p>
          ) : null}
          <div className="mt-4">
            {launched ? (
              <Link href={`/roi?campaign=${data.id}`} className={buttonClass("falls")}>
                Open the ROI dashboard
              </Link>
            ) : (
              <Button onClick={launch} disabled={pending}>
                {pending ? "Launching…" : "Launch campaign (simulated)"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Panel>
          <Eyebrow>Audience</Eyebrow>
          <p className="mt-2 leading-relaxed">{data.audience_segment}</p>
        </Panel>
        <Panel>
          <Eyebrow>Offer</Eyebrow>
          <p className="mt-2 leading-relaxed">{data.offer}</p>
        </Panel>
        <Panel>
          <Eyebrow>Pilot budget</Eyebrow>
          <p className="font-serif mt-2 text-5xl tabular-nums">{usd(data.budget_usd)}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {launched
              ? `${usd(data.spend_usd)} is counted as spend. Attributed revenue ${usd(data.revenue_usd)}. ROI ${roiLabel(data.roi_pct)}.`
              : "Launch marks this figure as spend inside the demo. No ad platform is called."}
          </p>
        </Panel>
        <Panel>
          <Eyebrow>Why this brief</Eyebrow>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{data.rationale}</p>
          <p className="mt-3 text-sm text-[var(--faint)]">
            {generatorLabel(data.generator)}. {data.generator_note}
          </p>
        </Panel>
      </div>
    </div>
  );
}
