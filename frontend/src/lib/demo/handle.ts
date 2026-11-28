import type { Campaign, CampaignDetail, Opportunity } from "@/lib/types";

import { buildTemplateCampaign, generatorStatus } from "./campaigns";
import {
  campaignContext,
  findRow,
  formulaText,
  seed,
  signalsPayload,
  sortedRows,
  toOpportunity,
} from "./catalogue";
import {
  loadLedger,
  saveLedger,
  type KeyValueStore,
  type Ledger,
  type StoredBooking,
  type StoredCampaign,
} from "./ledger";
import { chartLabel, roiPercent, roas, roundMoney } from "./metrics";

export class DemoError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "DemoError";
    this.status = status;
  }
}

const ATTRIBUTION_NOTE =
  "Last-click only. The whole booking value is credited to this campaign, which is treated as the guest's last touch. Earlier touches are not split. The ad platform and the booking are both simulated.";

const HOTSPOT_DETAIL =
  "This period is a hotspot. DemandOS will not draft a campaign that adds spend to a full attraction.";

const STEADY_DETAIL =
  "This period is steady. Demand and crowds are broadly in step, so it is not a growth campaign.";

const LAUNCH_FIRST_DETAIL =
  "Launch the campaign before recording a booking. Spend has to be on the books for the return to mean anything.";

function browserStore(): KeyValueStore {
  if (typeof window === "undefined") {
    throw new DemoError(500, "The demo ledger is only available in the browser.");
  }
  return window.localStorage;
}

function nowIso(): string {
  return new Date().toISOString();
}

function bookingsFor(ledger: Ledger, campaignId: number): StoredBooking[] {
  return ledger.bookings
    .filter((booking) => booking.campaign_id === campaignId)
    .sort((left, right) => (left.created_at < right.created_at ? -1 : left.created_at > right.created_at ? 1 : left.id - right.id));
}

function present(campaign: StoredCampaign, bookings: StoredBooking[]): Campaign {
  const revenue = roundMoney(bookings.reduce((sum, booking) => sum + booking.amount_usd, 0));
  const spend = campaign.spend_usd || 0;
  return {
    ...campaign,
    spend_usd: spend,
    revenue_usd: revenue,
    booking_count: bookings.length,
    roi_pct: roiPercent(spend, revenue),
    roas: roas(spend, revenue),
  };
}

function presentDetail(campaign: StoredCampaign, bookings: StoredBooking[]): CampaignDetail {
  return { ...present(campaign, bookings), bookings };
}

function ranked(ledger: Ledger): Opportunity[] {
  const byKey = new Map(ledger.campaigns.map((campaign) => [campaign.opportunity_key, campaign]));
  return sortedRows().map((row) => {
    const campaign = byKey.get(`${row.attraction.slug}--${row.period.key}`);
    return toOpportunity(row, campaign ? { id: campaign.id, status: campaign.status } : null);
  });
}

function requireCampaign(ledger: Ledger, id: number): StoredCampaign {
  const campaign = ledger.campaigns.find((item) => item.id === id);
  if (!campaign) throw new DemoError(404, "No campaign with that id.");
  return campaign;
}

function roiTotals(ledger: Ledger): {
  spend: number;
  revenue: number;
  bookings: number;
  roi_pct: number | null;
  roas: number | null;
} {
  const launched = ledger.campaigns.filter((campaign) => campaign.status === "launched");
  const spend = roundMoney(launched.reduce((sum, campaign) => sum + (campaign.spend_usd || 0), 0));
  let revenue = 0;
  let bookings = 0;
  for (const campaign of launched) {
    const rows = bookingsFor(ledger, campaign.id);
    revenue += rows.reduce((sum, booking) => sum + booking.amount_usd, 0);
    bookings += rows.length;
  }
  revenue = roundMoney(revenue);
  return {
    spend,
    revenue,
    bookings,
    roi_pct: roiPercent(spend, revenue),
    roas: roas(spend, revenue),
  };
}

function overview(ledger: Ledger) {
  const items = ranked(ledger);
  const gaps = items.filter((item) => item.classification === "gap");
  const hotspots = items.filter((item) => item.classification === "hotspot");
  const watches = items.filter((item) => item.classification === "watch");
  return {
    data_label: seed.data_label,
    destination: seed.destination,
    generator: generatorStatus(),
    counts: {
      attractions: new Set(items.map((item) => item.attraction_slug)).size,
      periods: new Set(items.map((item) => item.period_key)).size,
      signals: items.length,
      gaps: gaps.length,
      hotspots: hotspots.length,
      watches: watches.length,
      campaigns: ledger.campaigns.length,
    },
    top_gap: gaps[0] ?? null,
    fullest_hotspot: hotspots[0] ?? null,
    roi: roiTotals(ledger),
    formula: formulaText(),
  };
}

function opportunities(ledger: Ledger) {
  return {
    data_label: seed.data_label,
    formula: formulaText(),
    weights: seed.weights,
    thresholds: seed.thresholds,
    items: ranked(ledger),
  };
}

function createCampaign(ledger: Ledger, opportunityKey: string): CampaignDetail & { created: boolean } {
  const row = findRow(opportunityKey);
  if (!row) throw new DemoError(404, "No opportunity with that key.");
  const item = toOpportunity(row, null);
  if (item.classification === "hotspot") throw new DemoError(400, HOTSPOT_DETAIL);
  if (item.classification === "steady") throw new DemoError(400, STEADY_DETAIL);
  const existing = ledger.campaigns.find((campaign) => campaign.opportunity_key === item.key);
  if (existing) {
    return { ...presentDetail(existing, bookingsFor(ledger, existing.id)), created: false };
  }
  const draft = buildTemplateCampaign(campaignContext(row));
  const campaign: StoredCampaign = {
    id: ledger.next_campaign_id,
    opportunity_key: item.key,
    attraction_slug: item.attraction_slug,
    attraction_name: item.attraction_name,
    category: item.category,
    place: item.place,
    period_key: item.period_key,
    period_label: item.period_label,
    period_start: item.period_start,
    period_end: item.period_end,
    season_note: item.season_note,
    score: item.score,
    classification: item.classification,
    intent_gap: item.intent_gap,
    experience_gap: item.experience_gap,
    saturation: item.saturation,
    booking_rate: item.booking_rate,
    search_interest: item.search_interest,
    crowd_level: item.crowd_level,
    weather_score: item.weather_score,
    headline_reason: item.headline_reason,
    typical_booking_usd: item.typical_booking_usd,
    typical_party: item.typical_party,
    audience_segment: draft.audience_segment,
    channel: draft.channel,
    headline: draft.headline,
    body: draft.body,
    call_to_action: draft.call_to_action,
    offer: draft.offer,
    budget_usd: draft.budget_usd,
    spend_usd: 0,
    status: "draft",
    generator: draft.generator,
    generator_note: draft.generator_note,
    rationale: draft.rationale,
    created_at: nowIso(),
    launched_at: null,
  };
  ledger.next_campaign_id += 1;
  ledger.campaigns.push(campaign);
  return { ...presentDetail(campaign, []), created: true };
}

function launch(ledger: Ledger, id: number): Campaign {
  const campaign = requireCampaign(ledger, id);
  if (campaign.status !== "launched") {
    campaign.status = "launched";
    campaign.spend_usd = campaign.budget_usd;
    campaign.launched_at = nowIso();
  }
  return present(campaign, bookingsFor(ledger, campaign.id));
}

function simulateBooking(ledger: Ledger, id: number): CampaignDetail {
  const campaign = requireCampaign(ledger, id);
  if (campaign.status !== "launched") throw new DemoError(400, LAUNCH_FIRST_DETAIL);
  const existing = bookingsFor(ledger, campaign.id);
  const booking: StoredBooking = {
    id: ledger.next_booking_id,
    campaign_id: campaign.id,
    party_size: campaign.typical_party,
    amount_usd: campaign.typical_booking_usd,
    guest_label: `Simulated party ${existing.length + 1}`,
    attribution: "last_click",
    created_at: nowIso(),
  };
  ledger.next_booking_id += 1;
  ledger.bookings.push(booking);
  return presentDetail(campaign, bookingsFor(ledger, campaign.id));
}

function roi(ledger: Ledger) {
  const launched = ledger.campaigns
    .filter((campaign) => campaign.status === "launched")
    .sort((left, right) => {
      const a = left.launched_at ?? "";
      const b = right.launched_at ?? "";
      if (a < b) return -1;
      if (a > b) return 1;
      return left.id - right.id;
    });
  return {
    currency: seed.destination.currency,
    data_label: seed.data_label,
    attribution: "last_click",
    attribution_note: ATTRIBUTION_NOTE,
    totals: roiTotals(ledger),
    campaigns: launched.map((campaign) => {
      const base = present(campaign, bookingsFor(ledger, campaign.id));
      return {
        id: campaign.id,
        name: campaign.attraction_name,
        chart_label: chartLabel(campaign.attraction_name, campaign.period_label),
        period_label: campaign.period_label,
        channel: campaign.channel,
        status: campaign.status,
        spend: base.spend_usd,
        revenue: base.revenue_usd,
        bookings: base.booking_count,
        roi_pct: base.roi_pct,
        roas: base.roas,
        typical_booking_usd: campaign.typical_booking_usd,
        opportunity_key: campaign.opportunity_key,
      };
    }),
    draft_count: ledger.campaigns.filter((campaign) => campaign.status !== "launched").length,
  };
}

function readJson(init?: RequestInit): { opportunity_key?: string } {
  if (!init?.body) return {};
  try {
    const parsed: unknown = JSON.parse(String(init.body));
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as { opportunity_key?: string };
  } catch {
    throw new DemoError(400, "The request body was not JSON.");
  }
}

export async function handleDemoRequest<T>(
  path: string,
  init?: RequestInit,
  store: KeyValueStore = browserStore(),
): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const pathname = path.split("?")[0] ?? path;
  const ledger = loadLedger(store);
  let mutated = false;

  const save = () => {
    mutated = true;
  };

  let body: unknown;

  if (method === "GET" && pathname === "/api/health") {
    body = { status: "ok", service: "demandos" };
  } else if (method === "GET" && pathname === "/api/overview") {
    body = overview(ledger);
  } else if (method === "GET" && pathname === "/api/signals") {
    body = signalsPayload();
  } else if (method === "GET" && pathname === "/api/opportunities") {
    body = opportunities(ledger);
  } else if (method === "GET" && pathname.startsWith("/api/opportunities/")) {
    const key = decodeURIComponent(pathname.slice("/api/opportunities/".length));
    const row = findRow(key);
    if (!row) throw new DemoError(404, "No opportunity with that key.");
    const campaign = ledger.campaigns.find((item) => item.opportunity_key === `${row.attraction.slug}--${row.period.key}`);
    body = toOpportunity(row, campaign ? { id: campaign.id, status: campaign.status } : null);
  } else if (method === "GET" && pathname === "/api/campaigns") {
    const campaigns = [...ledger.campaigns].sort((left, right) =>
      left.created_at < right.created_at ? -1 : left.created_at > right.created_at ? 1 : left.id - right.id,
    );
    body = campaigns.map((campaign) => present(campaign, bookingsFor(ledger, campaign.id)));
  } else if (method === "POST" && pathname === "/api/campaigns") {
    const payload = readJson(init);
    if (!payload.opportunity_key) throw new DemoError(400, "Send an opportunity_key.");
    body = createCampaign(ledger, payload.opportunity_key);
    save();
  } else if (method === "GET" && pathname === "/api/roi") {
    body = roi(ledger);
  } else {
    const match = pathname.match(/^\/api\/campaigns\/(\d+)(?:\/(launch|bookings))?$/);
    if (!match) throw new DemoError(404, "No route matches that path.");
    const id = Number(match[1]);
    const action = match[2];
    if (!action && method === "GET") {
      const campaign = requireCampaign(ledger, id);
      body = presentDetail(campaign, bookingsFor(ledger, campaign.id));
    } else if (action === "launch" && method === "POST") {
      body = launch(ledger, id);
      save();
    } else if (action === "bookings" && method === "POST") {
      body = simulateBooking(ledger, id);
      save();
    } else {
      throw new DemoError(405, "Method not allowed.");
    }
  }

  if (mutated) saveLedger(store, ledger);
  return body as T;
}
