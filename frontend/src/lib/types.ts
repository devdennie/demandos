export type GeneratorStatus = {
  mode: string;
  note: string;
};

export type Destination = {
  slug: string;
  name: string;
  country: string;
  region: string;
  summary: string;
  currency: string;
  data_label: string;
  source_name: string;
  seeded_at: string;
};

export type Attraction = {
  slug: string;
  name: string;
  category: string;
  place: string;
  summary: string;
  typical_booking_usd: number;
  typical_party: number;
};

export type Period = {
  key: string;
  label: string;
  season_note: string;
  start: string;
  end: string;
};

export type Signal = {
  attraction_slug: string;
  attraction_name: string;
  category: string;
  place: string;
  period_key: string;
  period_label: string;
  period_start: string;
  period_end: string;
  season_note: string;
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  bookings: number;
  capacity: number;
  booking_rate: number;
  data_label: string;
};

export type SignalsResponse = {
  data_label: string;
  source_name: string;
  seeded_at: string;
  destination_name: string;
  periods: Period[];
  attractions: Attraction[];
  signals: Signal[];
};

export type Opportunity = {
  key: string;
  attraction_slug: string;
  attraction_name: string;
  category: string;
  place: string;
  summary: string;
  period_key: string;
  period_label: string;
  period_start: string;
  period_end: string;
  season_note: string;
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  bookings: number;
  capacity: number;
  booking_rate: number;
  intent_gap: number;
  experience_gap: number;
  saturation: number;
  intent_contribution: number;
  experience_contribution: number;
  score_exact: number;
  score: number;
  classification: string;
  headline_reason: string;
  reasons: string[];
  typical_booking_usd: number;
  typical_party: number;
  campaign_id: number | null;
  campaign_status: string | null;
};

export type OpportunitiesResponse = {
  data_label: string;
  formula: string;
  weights: { intent_gap: number; experience_gap: number };
  thresholds: { gap: number; watch: number; hotspot_saturation: number };
  items: Opportunity[];
};

export type RoiTotals = {
  spend: number;
  revenue: number;
  bookings: number;
  roi_pct: number | null;
  roas: number | null;
};

export type Overview = {
  data_label: string;
  destination: Destination;
  generator: GeneratorStatus;
  counts: {
    attractions: number;
    periods: number;
    signals: number;
    gaps: number;
    hotspots: number;
    watches: number;
    campaigns: number;
  };
  top_gap: Opportunity | null;
  fullest_hotspot: Opportunity | null;
  roi: RoiTotals;
  formula: string;
};

export type BookingRecord = {
  id: number;
  guest_label: string;
  party_size: number;
  amount_usd: number;
  attribution: string;
  created_at: string;
};

export type Campaign = {
  id: number;
  opportunity_key: string;
  attraction_slug: string;
  attraction_name: string;
  category: string;
  place: string;
  period_key: string;
  period_label: string;
  season_note: string;
  score: number;
  classification: string;
  intent_gap: number;
  experience_gap: number;
  saturation: number;
  booking_rate: number;
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  headline_reason: string;
  typical_booking_usd: number;
  typical_party: number;
  audience_segment: string;
  channel: string;
  headline: string;
  body: string;
  call_to_action: string;
  offer: string;
  budget_usd: number;
  spend_usd: number;
  status: string;
  generator: string;
  generator_note: string;
  rationale: string;
  created_at: string;
  launched_at: string | null;
  revenue_usd: number;
  booking_count: number;
  roi_pct: number | null;
  roas: number | null;
};

export type CampaignDetail = Campaign & {
  bookings: BookingRecord[];
  created?: boolean;
};

export type RoiCampaign = {
  id: number;
  name: string;
  chart_label: string;
  period_label: string;
  channel: string;
  status: string;
  spend: number;
  revenue: number;
  bookings: number;
  roi_pct: number | null;
  roas: number | null;
  typical_booking_usd: number;
  opportunity_key: string;
};

export type RoiResponse = {
  currency: string;
  data_label: string;
  attribution: string;
  attribution_note: string;
  totals: RoiTotals;
  campaigns: RoiCampaign[];
  draft_count: number;
};
