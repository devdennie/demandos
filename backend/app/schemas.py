"""API shapes. The browser consumes these and nothing else."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field


class GeneratorStatus(BaseModel):
    mode: str
    note: str


class DestinationOut(BaseModel):
    slug: str
    name: str
    country: str
    region: str
    summary: str
    currency: str
    data_label: str
    source_name: str
    seeded_at: datetime


class AttractionOut(BaseModel):
    slug: str
    name: str
    category: str
    place: str
    summary: str
    typical_booking_usd: float
    typical_party: int


class PeriodOut(BaseModel):
    key: str
    label: str
    season_note: str
    start: date
    end: date


class SignalOut(BaseModel):
    attraction_slug: str
    attraction_name: str
    category: str
    place: str
    period_key: str
    period_label: str
    period_start: date
    period_end: date
    season_note: str
    search_interest: int
    crowd_level: int
    weather_score: int
    bookings: int
    capacity: int
    booking_rate: int
    data_label: str


class SignalsResponse(BaseModel):
    data_label: str
    source_name: str
    seeded_at: datetime
    destination_name: str
    periods: list[PeriodOut]
    attractions: list[AttractionOut]
    signals: list[SignalOut]


class OpportunityOut(BaseModel):
    key: str
    attraction_slug: str
    attraction_name: str
    category: str
    place: str
    summary: str
    period_key: str
    period_label: str
    period_start: date
    period_end: date
    season_note: str
    search_interest: int
    crowd_level: int
    weather_score: int
    bookings: int
    capacity: int
    booking_rate: int
    intent_gap: int
    experience_gap: int
    saturation: int
    intent_contribution: float
    experience_contribution: float
    score_exact: float
    score: int
    classification: str
    headline_reason: str
    reasons: list[str]
    typical_booking_usd: float
    typical_party: int
    campaign_id: int | None = None
    campaign_status: str | None = None


class OpportunitiesResponse(BaseModel):
    data_label: str
    formula: str
    weights: dict[str, float]
    thresholds: dict[str, int]
    items: list[OpportunityOut]


class Counts(BaseModel):
    attractions: int
    periods: int
    signals: int
    gaps: int
    hotspots: int
    watches: int
    campaigns: int


class RoiTotals(BaseModel):
    spend: float
    revenue: float
    bookings: int
    roi_pct: float | None
    roas: float | None


class OverviewResponse(BaseModel):
    data_label: str
    destination: DestinationOut
    generator: GeneratorStatus
    counts: Counts
    top_gap: OpportunityOut | None
    fullest_hotspot: OpportunityOut | None
    roi: RoiTotals
    formula: str


class CampaignCreate(BaseModel):
    opportunity_key: str = Field(min_length=3)


class BookingOut(BaseModel):
    id: int
    guest_label: str
    party_size: int
    amount_usd: float
    attribution: str
    created_at: datetime


class CampaignOut(BaseModel):
    id: int
    opportunity_key: str
    attraction_slug: str
    attraction_name: str
    category: str
    place: str
    period_key: str
    period_label: str
    season_note: str
    score: int
    classification: str
    intent_gap: int
    experience_gap: int
    saturation: int
    booking_rate: int
    search_interest: int
    crowd_level: int
    weather_score: int
    headline_reason: str
    typical_booking_usd: float
    typical_party: int
    audience_segment: str
    channel: str
    headline: str
    body: str
    call_to_action: str
    offer: str
    budget_usd: int
    spend_usd: float
    status: str
    generator: str
    generator_note: str
    rationale: str
    created_at: datetime
    launched_at: datetime | None
    revenue_usd: float
    booking_count: int
    roi_pct: float | None
    roas: float | None


class CampaignDetail(CampaignOut):
    bookings: list[BookingOut]


class CampaignWriteResult(CampaignOut):
    created: bool


class RoiCampaign(BaseModel):
    id: int
    name: str
    chart_label: str
    period_label: str
    channel: str
    status: str
    spend: float
    revenue: float
    bookings: int
    roi_pct: float | None
    roas: float | None
    typical_booking_usd: float
    opportunity_key: str


class RoiResponse(BaseModel):
    currency: str
    data_label: str
    attribution: str
    attribution_note: str
    totals: RoiTotals
    campaigns: list[RoiCampaign]
    draft_count: int
