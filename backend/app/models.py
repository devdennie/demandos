"""SQLite tables. One file, one destination, no accounts."""

from __future__ import annotations

from datetime import date, datetime

from sqlmodel import Field, SQLModel


class Destination(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(index=True, unique=True)
    name: str
    country: str
    region: str
    summary: str
    currency: str = "USD"
    data_label: str
    source_name: str
    seeded_at: datetime


class Attraction(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    destination_id: int = Field(foreign_key="destination.id", index=True)
    slug: str = Field(index=True, unique=True)
    name: str
    category: str
    place: str
    summary: str
    typical_booking_usd: float
    typical_party: int


class Signal(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    attraction_id: int = Field(foreign_key="attraction.id", index=True)
    period_key: str = Field(index=True)
    period_start: date
    period_end: date
    period_label: str
    season_note: str
    search_interest: int
    crowd_level: int
    weather_score: int
    bookings: int
    capacity: int
    data_label: str


class Campaign(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    opportunity_key: str = Field(index=True, unique=True)
    attraction_id: int = Field(foreign_key="attraction.id", index=True)
    attraction_slug: str
    attraction_name: str
    category: str
    place: str
    period_key: str
    period_label: str
    period_start: date
    period_end: date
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
    spend_usd: float = 0
    status: str = "draft"
    generator: str
    generator_note: str
    rationale: str
    created_at: datetime
    launched_at: datetime | None = None


class Booking(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    campaign_id: int = Field(foreign_key="campaign.id", index=True)
    attraction_id: int = Field(foreign_key="attraction.id", index=True)
    party_size: int
    amount_usd: float
    guest_label: str
    attribution: str = "last_click"
    created_at: datetime
