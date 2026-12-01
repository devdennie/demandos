import { usd } from "@/lib/format";
import type { Campaign } from "@/lib/types";

export function AdProof({ campaign }: { campaign: Campaign }) {
  const meta = campaign.channel.startsWith("Meta");
  return (
    <figure className="overflow-hidden border border-black/10 bg-[#f7f3ec] text-[#1c1915]">
      <figcaption className="flex items-center justify-between border-b border-black/10 bg-[#efe8dc] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#6d655c]">
        <span>{meta ? "Sponsored post" : "Search ad"} · simulated</span>
        <span>{campaign.channel}</span>
      </figcaption>
      {meta ? (
        <div>
          <div className="bg-[#143028] px-5 py-8 text-[#f4f0e8]">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#d7c4a3]">Livingstone</p>
            <p className="font-serif mt-2 text-3xl leading-tight">{campaign.headline}</p>
          </div>
          <div className="px-5 py-5">
            <p className="text-sm leading-relaxed text-[#3e5147]">{campaign.body}</p>
            <p className="mt-4 inline-flex bg-[#1a211c] px-3 py-1.5 text-sm text-[#f4f0e8]">
              {campaign.call_to_action}
            </p>
          </div>
        </div>
      ) : (
        <div className="px-5 py-5">
          <p className="text-xs text-[#6d655c]">Ad · livingstone.demo/{campaign.period_key}</p>
          <p className="font-serif mt-2 text-3xl leading-tight text-[#143028]">{campaign.headline}</p>
          <p className="mt-3 text-sm leading-relaxed text-[#3e5147]">{campaign.body}</p>
          <p className="mt-4 text-sm font-medium">{campaign.call_to_action}</p>
        </div>
      )}
      <p className="border-t border-black/10 px-5 py-3 text-sm">
        Offer · {campaign.offer} Pilot budget {usd(campaign.budget_usd)}.
      </p>
    </figure>
  );
}
