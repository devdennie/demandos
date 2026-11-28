"use client";

import Link from "next/link";
import { useState } from "react";

import { AdProof } from "@/components/ad-proof";
import { Badge, Button, ClassBadge, ErrorBlock, LoadingBlock, Panel } from "@/components/ui";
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
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--copper)]">
        03 · Campaign
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ClassBadge classification={data.classification} />
        <Badge tone={launched ? "live" : "draft"}>{launched ? "Live · simulated" : "Draft"}</Badge>
        <span className="text-sm text-[var(--muted)]">Score {data.score}</span>
      </div>
      <h1 className="font-serif mt-3 text-4xl leading-tight sm:text-5xl">{data.attraction_name}</h1>
      <p className="mt-2 text-lg text-[var(--muted)]">
        {data.place} · {data.period_label}
      </p>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">{data.headline_reason}</p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <AdProof campaign={data} />
        <div className="flex flex-col gap-4">
          <Panel>
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--faint)]">Audience</h2>
            <p className="mt-2 leading-relaxed">{data.audience_segment}</p>
          </Panel>
          <Panel>
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--faint)]">Offer</h2>
            <p className="mt-2 leading-relaxed">{data.offer}</p>
          </Panel>
          <Panel>
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--faint)]">
              Pilot budget
            </h2>
            <p className="font-serif mt-1 text-4xl tabular-nums">{usd(data.budget_usd)}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {launched
                ? `${usd(data.spend_usd)} is counted as spend. Attributed revenue ${usd(data.revenue_usd)}. ROI ${roiLabel(data.roi_pct)}.`
                : "Launch marks this figure as spend inside the demo. No ad platform is called."}
            </p>
          </Panel>
          <Panel>
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--faint)]">
              Why this brief
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{data.rationale}</p>
            <p className="mt-3 text-sm text-[var(--faint)]">
              {generatorLabel(data.generator)}. {data.generator_note}
            </p>
          </Panel>
          {actionError ? (
            <p className="text-sm text-[var(--hot)]" role="alert">
              {actionError}
            </p>
          ) : null}
          {launched ? (
            <Link href={`/roi?campaign=${data.id}`}>
              <Button tone="falls">Open the ROI dashboard</Button>
            </Link>
          ) : (
            <Button onClick={launch} disabled={pending}>
              {pending ? "Launching…" : "Launch campaign (simulated)"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
