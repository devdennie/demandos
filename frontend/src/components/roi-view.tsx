"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { RoiChart } from "@/components/roi-chart";
import { Button, ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/ui";
import { api, useResource } from "@/lib/api";
import { roiLabel, usd } from "@/lib/format";
import type { CampaignDetail, RoiResponse } from "@/lib/types";

export function RoiView() {
  const params = useSearchParams();
  const highlight = params.get("campaign");
  const { status, data, error, reload } = useResource<RoiResponse>("/api/roi");
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (status === "loading") return <LoadingBlock label="Loading the ledger…" />;
  if (status === "error" || !data) {
    return <ErrorBlock message={error ?? "The return could not be loaded."} onRetry={reload} />;
  }

  async function simulate(id: number, amount: number, name: string) {
    setPendingId(id);
    setActionError(null);
    try {
      const detail = await api<CampaignDetail>(`/api/campaigns/${id}/bookings`, { method: "POST" });
      const latest = detail.bookings[detail.bookings.length - 1];
      setNotice(
        `${latest?.guest_label ?? "Booking"} recorded. ${usd(amount)} attributed to ${name}. Last-click.`,
      );
      reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "The booking could not be recorded.");
    } finally {
      setPendingId(null);
    }
  }

  const totals = data.totals;
  const perDollar =
    totals.roas === null ? null : `${usd(totals.roas, 2)} back per US$1`;

  return (
    <div>
      <PageHeader
        kicker="04 · Return"
        title="The return on every dollar."
        lede="Spend against attributed revenue. Last-click only: the whole booking sits on the campaign that was launched for that visit."
      />
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">{data.attribution_note}</p>

      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Spend" value={usd(totals.spend)} />
        <Tile label="Attributed revenue" value={usd(totals.revenue)} />
        <Tile label="ROI" value={roiLabel(totals.roi_pct)} hint={perDollar ?? undefined} />
        <Tile label="Attributed bookings" value={String(totals.bookings)} />
      </dl>

      {data.campaigns.length === 0 ? (
        <Panel className="mt-8">
          <h2 className="font-serif text-2xl">Nothing launched yet.</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
            Build a gap campaign and launch it. The bars will show spend against attributed revenue.
            {data.draft_count > 0
              ? ` You have ${data.draft_count} draft${data.draft_count === 1 ? "" : "s"} that ${data.draft_count === 1 ? "is" : "are"} not on this chart until launch.`
              : ""}
          </p>
          <Link href="/opportunities" className="mt-4 inline-block text-sm font-medium text-[var(--copper)]">
            Choose a gap
          </Link>
        </Panel>
      ) : (
        <Panel className="mt-8">
          <h2 className="font-serif text-2xl">Spend and attributed revenue</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Dark is spend. Green is revenue credited to that campaign. Hover a pair for the ROI.
          </p>
          <div className="mt-4">
            <RoiChart
              points={data.campaigns.map((campaign) => ({
                chart_label: campaign.chart_label,
                name: `${campaign.name} · ${campaign.period_label}`,
                spend: campaign.spend,
                revenue: campaign.revenue,
                roi_pct: campaign.roi_pct,
                bookings: campaign.bookings,
              }))}
            />
          </div>
          <p className="text-xs text-[var(--faint)]">US dollars. One chart for the whole demo.</p>
        </Panel>
      )}

      {notice ? (
        <p className="mt-4 rounded-xl bg-[var(--good-soft)] px-4 py-3 text-sm" role="status">
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p className="mt-4 text-sm text-[var(--hot)]" role="alert">
          {actionError}
        </p>
      ) : null}

      {data.campaigns.length > 0 ? (
        <ul className="mt-6 flex flex-col gap-3 md:hidden">
          {data.campaigns.map((campaign) => (
            <li
              key={campaign.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4"
            >
              <p className="font-medium">{campaign.name}</p>
              <p className="text-sm text-[var(--muted)]">
                {campaign.period_label} · {campaign.channel}
              </p>
              <p className="mt-2 text-sm tabular-nums">
                Spend {usd(campaign.spend)} · revenue {usd(campaign.revenue)} · ROI {roiLabel(campaign.roi_pct)}
              </p>
              <Button
                className="mt-3 w-full"
                tone="falls"
                disabled={pendingId === campaign.id}
                onClick={() => simulate(campaign.id, campaign.typical_booking_usd, campaign.chart_label)}
              >
                {pendingId === campaign.id
                  ? "Recording…"
                  : `Simulate booking · ${usd(campaign.typical_booking_usd)}`}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {data.campaigns.length > 0 ? (
        <div className="mt-6 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              Launched campaigns with spend, attributed revenue, and ROI
            </caption>
            <thead className="text-xs uppercase tracking-[0.12em] text-[var(--faint)]">
              <tr>
                <th className="py-2 pr-3 font-medium">Campaign</th>
                <th className="py-2 pr-3 font-medium">Spend</th>
                <th className="py-2 pr-3 font-medium">Revenue</th>
                <th className="py-2 pr-3 font-medium">ROI</th>
                <th className="py-2 font-medium">Ledger</th>
              </tr>
            </thead>
            <tbody>
              {data.campaigns.map((campaign) => {
                const selected = highlight === String(campaign.id);
                return (
                  <tr
                    key={campaign.id}
                    className={selected ? "bg-[var(--mist)]" : undefined}
                  >
                    <td className="py-3 pr-3">
                      <Link href={`/campaigns/${campaign.id}`} className="font-medium">
                        {campaign.name}
                      </Link>
                      <span className="block text-[var(--muted)]">
                        {campaign.period_label} · {campaign.channel}
                      </span>
                    </td>
                    <td className="py-3 pr-3 tabular-nums">{usd(campaign.spend)}</td>
                    <td className="py-3 pr-3 tabular-nums">{usd(campaign.revenue)}</td>
                    <td className="py-3 pr-3 tabular-nums">{roiLabel(campaign.roi_pct)}</td>
                    <td className="py-3">
                      <Button
                        tone="falls"
                        disabled={pendingId === campaign.id}
                        onClick={() =>
                          simulate(campaign.id, campaign.typical_booking_usd, campaign.chart_label)
                        }
                      >
                        {pendingId === campaign.id
                          ? "Recording…"
                          : `Simulate booking · ${usd(campaign.typical_booking_usd)}`}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] px-4 py-3">
      <dt className="text-xs uppercase tracking-[0.12em] text-[var(--faint)]">{label}</dt>
      <dd className="font-serif mt-1 text-2xl tabular-nums">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}
