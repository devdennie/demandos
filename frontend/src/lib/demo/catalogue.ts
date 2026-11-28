import seed from "./seed.json";

import type { CampaignContext } from "./campaigns";
import { FORMULA, scoreSignal, type ScoreResult } from "./scoring";
import type { Attraction, Opportunity, Period, Signal } from "@/lib/types";

export type SeedAttraction = (typeof seed.attractions)[number];

const CLASS_ORDER: Record<string, number> = { gap: 0, watch: 1, steady: 2, hotspot: 3 };

type ScoredRow = {
  attraction: SeedAttraction;
  period: (typeof seed.periods)[number];
  signal: {
    search: number;
    crowd: number;
    weather: number;
    bookings: number;
    capacity: number;
  };
  score: ScoreResult;
};

function rows(): ScoredRow[] {
  const attractions = new Map(seed.attractions.map((item) => [item.slug, item]));
  const periods = new Map(seed.periods.map((item) => [item.key, item]));
  return seed.signals.map((signal) => {
    const attraction = attractions.get(signal.slug);
    const period = periods.get(signal.period);
    if (!attraction || !period) {
      throw new Error(`Seed is missing ${signal.slug} ${signal.period}.`);
    }
    return {
      attraction,
      period,
      signal,
      score: scoreSignal({
        search_interest: signal.search,
        crowd_level: signal.crowd,
        weather_score: signal.weather,
        bookings: signal.bookings,
        capacity: signal.capacity,
      }),
    };
  });
}

function sortKey(row: ScoredRow): [number, number, number, string] | [number, number, string] {
  const { score, attraction } = row;
  if (score.classification === "hotspot") {
    return [3, -score.saturation, -score.score, attraction.name];
  }
  return [CLASS_ORDER[score.classification] ?? 9, -score.score, attraction.name];
}

function compareKeys(
  left: [number, number, number, string] | [number, number, string],
  right: [number, number, number, string] | [number, number, string],
): number {
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === undefined) return -1;
    if (b === undefined) return 1;
    if (a < b) return -1;
    if (a > b) return 1;
  }
  return 0;
}

export function sortedRows(): ScoredRow[] {
  return [...rows()].sort((left, right) => compareKeys(sortKey(left), sortKey(right)));
}

export function opportunityKey(slug: string, periodKey: string): string {
  return `${slug}--${periodKey}`;
}

export function parseOpportunityKey(key: string): [string, string] | null {
  const separator = key.indexOf("--");
  if (separator <= 0) return null;
  const slug = key.slice(0, separator);
  const periodKey = key.slice(separator + 2);
  if (!slug || periodKey.length !== 7 || periodKey[4] !== "-") return null;
  const [year, month] = periodKey.split("-");
  if (!year || !month || !/^\d+$/.test(year) || !/^\d+$/.test(month)) return null;
  const monthNumber = Number(month);
  if (monthNumber < 1 || monthNumber > 12) return null;
  return [slug, periodKey];
}

export function toOpportunity(
  row: ScoredRow,
  campaign: { id: number; status: string } | null,
): Opportunity {
  const { attraction, period, score } = row;
  return {
    key: opportunityKey(attraction.slug, period.key),
    attraction_slug: attraction.slug,
    attraction_name: attraction.name,
    category: attraction.category,
    place: attraction.place,
    summary: attraction.summary,
    period_key: period.key,
    period_label: period.label,
    period_start: period.start,
    period_end: period.end,
    season_note: period.season_note,
    search_interest: score.search_interest,
    crowd_level: score.crowd_level,
    weather_score: score.weather_score,
    bookings: score.bookings,
    capacity: score.capacity,
    booking_rate: score.booking_rate,
    intent_gap: score.intent_gap,
    experience_gap: score.experience_gap,
    saturation: score.saturation,
    intent_contribution: score.intent_contribution,
    experience_contribution: score.experience_contribution,
    score_exact: score.score_exact,
    score: score.score,
    classification: score.classification,
    headline_reason: score.headline_reason,
    reasons: score.reasons,
    typical_booking_usd: attraction.typical_booking_usd,
    typical_party: attraction.typical_party,
    campaign_id: campaign?.id ?? null,
    campaign_status: campaign?.status ?? null,
  };
}

export function campaignContext(row: ScoredRow): CampaignContext {
  const { attraction, period, score } = row;
  return {
    destination_name: seed.destination.name,
    country: seed.destination.country,
    attraction_name: attraction.name,
    attraction_slug: attraction.slug,
    category: attraction.category,
    place: attraction.place,
    period_label: period.label,
    month: Number(period.key.split("-")[1]),
    season_note: period.season_note,
    search_interest: score.search_interest,
    crowd_level: score.crowd_level,
    weather_score: score.weather_score,
    booking_rate: score.booking_rate,
    bookings: score.bookings,
    capacity: score.capacity,
    intent_gap: score.intent_gap,
    experience_gap: score.experience_gap,
    saturation: score.saturation,
    score: score.score,
    classification: score.classification,
    typical_booking_usd: attraction.typical_booking_usd,
    headline_reason: score.headline_reason,
  };
}

export function findRow(key: string): ScoredRow | null {
  const parsed = parseOpportunityKey(key);
  if (!parsed) return null;
  const [slug, periodKey] = parsed;
  return rows().find((row) => row.attraction.slug === slug && row.period.key === periodKey) ?? null;
}

export function signalsPayload(): {
  data_label: string;
  source_name: string;
  seeded_at: string;
  destination_name: string;
  periods: Period[];
  attractions: Attraction[];
  signals: Signal[];
} {
  const periodMap = new Map<string, Period>();
  const signals: Signal[] = rows().map((row) => {
    periodMap.set(row.period.key, {
      key: row.period.key,
      label: row.period.label,
      season_note: row.period.season_note,
      start: row.period.start,
      end: row.period.end,
    });
    return {
      attraction_slug: row.attraction.slug,
      attraction_name: row.attraction.name,
      category: row.attraction.category,
      place: row.attraction.place,
      period_key: row.period.key,
      period_label: row.period.label,
      period_start: row.period.start,
      period_end: row.period.end,
      season_note: row.period.season_note,
      search_interest: row.signal.search,
      crowd_level: row.signal.crowd,
      weather_score: row.signal.weather,
      bookings: row.signal.bookings,
      capacity: row.signal.capacity,
      booking_rate: row.score.booking_rate,
      data_label: seed.data_label,
    };
  });
  signals.sort((left, right) => {
    if (left.period_start < right.period_start) return -1;
    if (left.period_start > right.period_start) return 1;
    if (left.attraction_name < right.attraction_name) return -1;
    if (left.attraction_name > right.attraction_name) return 1;
    return 0;
  });
  const attractions = [...seed.attractions].sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
  );
  const periods = [...periodMap.values()].sort((left, right) =>
    left.start < right.start ? -1 : left.start > right.start ? 1 : 0,
  );
  return {
    data_label: seed.data_label,
    source_name: seed.source_name,
    seeded_at: seed.seeded_at,
    destination_name: seed.destination.name,
    periods,
    attractions,
    signals,
  };
}

export function formulaText(): string {
  return FORMULA;
}

export { seed };
