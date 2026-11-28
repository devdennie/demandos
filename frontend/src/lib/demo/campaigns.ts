import seed from "./seed.json";

import { roundHalfUp } from "./scoring";

const PILOT_MIN = 400;
const PILOT_MAX = 1200;

export const TEMPLATE_NOTE =
  "No LLM API key is set. Campaigns are written by the built-in template generator, which is deterministic and does not need a network call.";

export type CampaignContext = {
  destination_name: string;
  country: string;
  attraction_name: string;
  attraction_slug: string;
  category: string;
  place: string;
  period_label: string;
  month: number;
  season_note: string;
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  booking_rate: number;
  bookings: number;
  capacity: number;
  intent_gap: number;
  experience_gap: number;
  saturation: number;
  score: number;
  classification: string;
  typical_booking_usd: number;
  headline_reason: string;
};

export type CampaignDraft = {
  audience_segment: string;
  channel: string;
  headline: string;
  body: string;
  call_to_action: string;
  offer: string;
  budget_usd: number;
  rationale: string;
  generator: string;
  generator_note: string;
};

type Hero = {
  slug: string;
  month: number;
  audience: string;
  headline: string;
  body: string;
  cta: string;
  offer: string;
};

const HERO = new Map<string, Hero>(
  seed.heroes.map((hero) => [`${hero.slug}:${hero.month}`, hero]),
);

export function suggestBudgetUsd(score: number): number {
  const raw = 360 + Math.max(0, score) * 5;
  const stepped = roundHalfUp(raw / 50) * 50;
  return Math.max(PILOT_MIN, Math.min(PILOT_MAX, stepped));
}

function formatUsd(amount: number): string {
  return `US$${amount.toLocaleString("en-US")}`;
}

export function chooseChannel(ctx: CampaignContext): [string, string] {
  if (ctx.intent_gap >= 30 && ctx.search_interest >= 60 && ctx.intent_gap >= ctx.experience_gap) {
    return [
      "Google Search",
      "People are already searching. Search ads meet them there, instead of a generic brand campaign spending the same dollar on someone who is not in market.",
    ];
  }
  if (ctx.category === "heritage" || ctx.category === "culture") {
    return [
      "Meta (Instagram & Facebook)",
      "This visit is not what most travellers type into a search box. A visual campaign with one concrete offer reaches people who would otherwise only see the Falls.",
    ];
  }
  return [
    "Meta (Instagram & Facebook)",
    "Conditions are ahead of the crowds. A short visual campaign sells this visit to travellers who are still choosing dates.",
  ];
}

function composed(ctx: CampaignContext): [string, string, string, string, string] {
  const month = ctx.period_label;
  const audience =
    `Travellers already searching for ${ctx.destination_name} or Victoria Falls ` +
    `who have not booked ${ctx.attraction_name} in ${month}.`;
  const poolOpen = new Set([8, 9, 10, 11, 12, 1]);
  if (ctx.attraction_slug === "devils-pool" && !poolOpen.has(ctx.month)) {
    return [
      audience,
      "Devil's Pool is closed this month. Do not sell the swim.",
      `${ctx.season_note} Search still mentions the pool, but the boats are not running a swim. Point that interest at a visit that is actually open, or wait for low water.`,
      "See what is open",
      "No swim offer while the pool is closed.",
    ];
  }
  if (ctx.intent_gap >= ctx.experience_gap) {
    return [
      audience,
      `Demand for ${ctx.attraction_name} is ahead of the diary.`,
      `In ${month}, search interest is ${ctx.search_interest} and the booking rate is ${ctx.booking_rate}%. This campaign speaks only to people already looking, with one offer for this visit, instead of another generic Victoria Falls ad.`,
      "Check mid-week dates",
      `A ${month} rate for ${ctx.attraction_name}, mid-week only.`,
    ];
  }
  return [
    audience,
    `${ctx.attraction_name} is ready. It is not busy.`,
    `In ${month}, conditions score ${ctx.weather_score} and crowds sit at ${ctx.crowd_level}. The visit can take more guests. This campaign sells that specific hour, not the peak-season viewpoint.`,
    "Add this visit",
    `A ${month} add-on: ${ctx.attraction_name}, booked with any Falls stay.`,
  ];
}

function copyFor(ctx: CampaignContext): [string, string, string, string, string] {
  const hero = HERO.get(`${ctx.attraction_slug}:${ctx.month}`);
  if (hero) return [hero.audience, hero.headline, hero.body, hero.cta, hero.offer];
  return composed(ctx);
}

export function buildTemplateCampaign(ctx: CampaignContext): CampaignDraft {
  const [channel, channelReason] = chooseChannel(ctx);
  const [audience, headline, body, callToAction, offer] = copyFor(ctx);
  const budget = suggestBudgetUsd(ctx.score);
  const rationale =
    `${ctx.headline_reason} ${channelReason} ` +
    `Pilot budget is ${formatUsd(budget)} for ${ctx.period_label} only — a test, ` +
    "not a season-long brand campaign.";
  return {
    audience_segment: audience,
    channel,
    headline,
    body,
    call_to_action: callToAction,
    offer,
    budget_usd: budget,
    rationale,
    generator: "template",
    generator_note: TEMPLATE_NOTE,
  };
}

export function generatorStatus(): { mode: string; note: string } {
  return { mode: "template", note: TEMPLATE_NOTE };
}
