"""Turn stored signals into ranked, explainable opportunities."""

from __future__ import annotations

from sqlmodel import Session, select

from app.models import Attraction, Campaign, Signal
from app.scoring import (
    EXPERIENCE_WEIGHT,
    FORMULA,
    GAP_THRESHOLD,
    HOTSPOT_SATURATION,
    INTENT_WEIGHT,
    WATCH_THRESHOLD,
    SignalInput,
    ScoreResult,
    score_signal,
)


def opportunity_key(slug: str, period_key: str) -> str:
    return f"{slug}--{period_key}"


def parse_opportunity_key(key: str) -> tuple[str, str]:
    if "--" not in key:
        raise ValueError("Unrecognised opportunity")
    slug, period_key = key.split("--", 1)
    if not slug or len(period_key) != 7 or period_key[4] != "-":
        raise ValueError("Unrecognised opportunity")
    year, month = period_key.split("-")
    if not (year.isdigit() and month.isdigit()):
        raise ValueError("Unrecognised opportunity")
    if not 1 <= int(month) <= 12:
        raise ValueError("Unrecognised opportunity")
    return slug, period_key


def score_row(signal: Signal) -> ScoreResult:
    return score_signal(
        SignalInput(
            search_interest=signal.search_interest,
            crowd_level=signal.crowd_level,
            weather_score=signal.weather_score,
            bookings=signal.bookings,
            capacity=signal.capacity,
        )
    )


def list_rows(session: Session) -> list[tuple[Attraction, Signal, ScoreResult]]:
    pairs = session.exec(
        select(Attraction, Signal)
        .join(Signal, Signal.attraction_id == Attraction.id)
        .order_by(Signal.period_start, Attraction.name)
    ).all()
    return [(attraction, signal, score_row(signal)) for attraction, signal in pairs]


def campaign_index(session: Session) -> dict[str, Campaign]:
    campaigns = session.exec(select(Campaign)).all()
    return {campaign.opportunity_key: campaign for campaign in campaigns}


_CLASS_ORDER = {"gap": 0, "watch": 1, "steady": 2, "hotspot": 3}


def sort_rows(
    rows: list[tuple[Attraction, Signal, ScoreResult]],
) -> list[tuple[Attraction, Signal, ScoreResult]]:
    def key(item: tuple[Attraction, Signal, ScoreResult]) -> tuple:
        attraction, _signal, score = item
        if score.classification == "hotspot":
            return (3, -score.saturation, -score.score, attraction.name)
        return (_CLASS_ORDER[score.classification], -score.score, attraction.name)

    return sorted(rows, key=key)


def weights() -> dict[str, float]:
    return {"intent_gap": INTENT_WEIGHT, "experience_gap": EXPERIENCE_WEIGHT}


def thresholds() -> dict[str, int]:
    return {
        "gap": GAP_THRESHOLD,
        "watch": WATCH_THRESHOLD,
        "hotspot_saturation": HOTSPOT_SATURATION,
    }


def formula() -> str:
    return FORMULA
