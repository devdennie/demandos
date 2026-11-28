import { usd } from "@/lib/format";
import type { Campaign } from "@/lib/types";

export function AdProof({ campaign }: { campaign: Campaign }) {
  const meta = campaign.channel.startsWith("Meta");
  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
      <figcaption className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--paper-2)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[var(--faint)]">
        <span>{meta ? "Sponsored post" : "Search ad"} · simulated</span>
        <span>{campaign.channel}</span>
      </figcaption>
      {meta ? (
        <div>
          <div className="bg-[var(--falls)] px-5 py-8 text-[var(--paper)]">
            <p className="text-xs uppercase tracking-[0.14em] text-[#d7efe4]">Livingstone</p>
            <p className="font-serif mt-2 text-3xl leading-tight">{campaign.headline}</p>
          </div>
          <div className="px-5 py-5">
            <p className="text-sm leading-relaxed text-[var(--muted)]">{campaign.body}</p>
            <p className="mt-4 inline-flex rounded-full bg-[var(--deep)] px-3 py-1.5 text-sm text-[var(--paper)]">
              {campaign.call_to_action}
            </p>
          </div>
        </div>
      ) : (
        <div className="px-5 py-5">
          <p className="text-xs text-[var(--faint)]">Ad · livingstone.demo/{campaign.period_key}</p>
          <p className="font-serif mt-2 text-2xl leading-tight text-[var(--falls-deep)]">{campaign.headline}</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{campaign.body}</p>
          <p className="mt-4 text-sm font-medium">{campaign.call_to_action}</p>
        </div>
      )}
      <p className="border-t border-[var(--line)] px-5 py-3 text-sm">
        Offer · {campaign.offer} Pilot budget {usd(campaign.budget_usd)}.
      </p>
    </figure>
  );
}
