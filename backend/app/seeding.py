"""Simulated Livingstone signals.

Every number in this module is synthetic. The pattern is deliberate: July and
August at the Falls and on the river are full, while a handful of real visits
in quieter months show high intent and empty diaries. That is the demo.
"""

from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import delete
from sqlmodel import Session, select

from app.constants import DATA_LABEL, SOURCE_NAME
from app.database import get_engine, init_db
from app.models import Attraction, Booking, Campaign, Destination, Signal
from app.opportunities import list_rows, sort_rows

# search, crowd, weather, bookings, capacity
_Signal = tuple[int, int, int, int, int]

PERIODS: list[dict] = [
    {
        "key": "2026-03",
        "start": date(2026, 3, 1),
        "end": date(2026, 3, 31),
        "label": "March 2026",
        "note": (
            "High water, green season. The gorge is full and the spray is heavy. "
            "Devil's Pool is closed."
        ),
    },
    {
        "key": "2026-05",
        "start": date(2026, 5, 1),
        "end": date(2026, 5, 31),
        "label": "May 2026",
        "note": (
            "Peak volume over the Falls. Mornings are cooler. Devil's Pool stays closed."
        ),
    },
    {
        "key": "2026-07",
        "start": date(2026, 7, 1),
        "end": date(2026, 7, 31),
        "label": "July 2026",
        "note": (
            "Dry-season peak. Clear views, busy lodges, and the school-holiday rush. "
            "The pool is still too high to swim."
        ),
    },
    {
        "key": "2026-08",
        "start": date(2026, 8, 1),
        "end": date(2026, 8, 31),
        "label": "August 2026",
        "note": (
            "Peak holiday month. The viewpoints queue, the cruise decks fill, "
            "and Devil's Pool is only just opening."
        ),
    },
    {
        "key": "2026-10",
        "start": date(2026, 10, 1),
        "end": date(2026, 10, 31),
        "label": "October 2026",
        "note": "Low water. Devil's Pool is open. Days are hot, and mid-week is quiet.",
    },
    {
        "key": "2026-11",
        "start": date(2026, 11, 1),
        "end": date(2026, 11, 30),
        "label": "November 2026",
        "note": (
            "Late shoulder, before the rains. Wildlife is concentrated and "
            "international arrivals have thinned."
        ),
    },
]

ATTRACTIONS: list[dict] = [
    {
        "slug": "victoria-falls",
        "name": "Victoria Falls rainforest walk",
        "category": "nature",
        "place": "Eastern Cataract",
        "summary": (
            "The main paid entry on the Zambian side: spray, the Knife-edge Bridge, "
            "and the view into the gorge."
        ),
        "typical_booking_usd": 90,
        "typical_party": 2,
    },
    {
        "slug": "devils-pool",
        "name": "Devil's Pool, Livingstone Island",
        "category": "nature",
        "place": "Livingstone Island",
        "summary": (
            "A seasonal swim at the lip of the Falls, reached by boat. "
            "Open only when the Zambezi is low."
        ),
        "typical_booking_usd": 320,
        "typical_party": 2,
    },
    {
        "slug": "rhino-walk",
        "name": "Mosi-oa-Tunya rhino walk",
        "category": "wildlife",
        "place": "Mosi-oa-Tunya National Park",
        "summary": "A guided walk with the white rhinos in the national park beside the Falls.",
        "typical_booking_usd": 150,
        "typical_party": 2,
    },
    {
        "slug": "zambezi-cruise",
        "name": "Zambezi sunset cruise",
        "category": "cruise",
        "place": "Zambezi, above the Falls",
        "summary": "An evening cruise on the Zambezi above the Falls, where the river is at its widest.",
        "typical_booking_usd": 140,
        "typical_party": 2,
    },
    {
        "slug": "livingstone-museum",
        "name": "Livingstone Museum",
        "category": "heritage",
        "place": "Town centre",
        "summary": (
            "Zambia's oldest museum: archaeology, ethnography, and the history "
            "of the Falls and the town."
        ),
        "typical_booking_usd": 48,
        "typical_party": 4,
    },
    {
        "slug": "mukuni-village",
        "name": "Mukuni Village visit",
        "category": "culture",
        "place": "Mukuni",
        "summary": "A guided visit to Mukuni, the village most itineraries skip on the way to the viewpoint.",
        "typical_booking_usd": 80,
        "typical_party": 2,
    },
]

# Keyed by (attraction slug, period key). Values are simulated.
SIGNALS: dict[tuple[str, str], _Signal] = {
    ("victoria-falls", "2026-03"): (68, 42, 58, 160, 420),
    ("victoria-falls", "2026-05"): (80, 58, 66, 250, 420),
    ("victoria-falls", "2026-07"): (95, 86, 90, 360, 420),
    ("victoria-falls", "2026-08"): (98, 93, 86, 410, 420),
    ("victoria-falls", "2026-10"): (72, 48, 90, 190, 420),
    ("victoria-falls", "2026-11"): (58, 34, 80, 130, 420),
    ("devils-pool", "2026-03"): (22, 5, 12, 4, 80),
    ("devils-pool", "2026-05"): (30, 6, 18, 6, 80),
    ("devils-pool", "2026-07"): (48, 18, 40, 16, 100),
    ("devils-pool", "2026-08"): (86, 64, 78, 90, 140),
    ("devils-pool", "2026-10"): (92, 28, 95, 26, 140),
    ("devils-pool", "2026-11"): (84, 48, 90, 70, 140),
    ("rhino-walk", "2026-03"): (40, 22, 48, 30, 160),
    ("rhino-walk", "2026-05"): (55, 40, 70, 60, 170),
    ("rhino-walk", "2026-07"): (78, 74, 88, 150, 180),
    ("rhino-walk", "2026-08"): (82, 80, 86, 160, 180),
    ("rhino-walk", "2026-10"): (70, 36, 90, 70, 180),
    ("rhino-walk", "2026-11"): (81, 24, 84, 34, 180),
    ("zambezi-cruise", "2026-03"): (76, 26, 73, 30, 150),
    ("zambezi-cruise", "2026-05"): (70, 46, 74, 78, 160),
    ("zambezi-cruise", "2026-07"): (84, 70, 88, 140, 170),
    ("zambezi-cruise", "2026-08"): (90, 88, 92, 168, 180),
    ("zambezi-cruise", "2026-10"): (64, 40, 94, 72, 160),
    ("zambezi-cruise", "2026-11"): (60, 38, 86, 64, 160),
    ("livingstone-museum", "2026-03"): (48, 20, 80, 40, 220),
    ("livingstone-museum", "2026-05"): (42, 24, 74, 48, 220),
    ("livingstone-museum", "2026-07"): (55, 14, 91, 30, 220),
    ("livingstone-museum", "2026-08"): (50, 28, 88, 55, 220),
    ("livingstone-museum", "2026-10"): (46, 22, 86, 50, 220),
    ("livingstone-museum", "2026-11"): (44, 18, 78, 36, 220),
    ("mukuni-village", "2026-03"): (36, 16, 55, 14, 100),
    ("mukuni-village", "2026-05"): (40, 22, 68, 22, 100),
    ("mukuni-village", "2026-07"): (58, 48, 84, 50, 110),
    ("mukuni-village", "2026-08"): (62, 58, 86, 70, 110),
    ("mukuni-village", "2026-10"): (63, 22, 90, 24, 100),
    ("mukuni-village", "2026-11"): (52, 30, 82, 28, 100),
}

DESTINATION = {
    "slug": "livingstone",
    "name": "Livingstone",
    "country": "Zambia",
    "region": "Southern Province",
    "summary": (
        "Livingstone is the Zambian town beside Mosi-oa-Tunya, the waterfall the world "
        "calls Victoria Falls. July and August fill themselves. The spend that gets wasted "
        "is the generic ad in those same months, while October at Devil's Pool, November "
        "with the rhinos, and the museum in town go half empty."
    ),
}


def seed(reset: bool = False) -> dict:
    init_db()
    with Session(get_engine()) as session:
        existing = session.exec(select(Destination)).first()
        if existing and not reset:
            return _summary(session, reset=False)
        if existing and reset:
            for model in (Booking, Campaign, Signal, Attraction, Destination):
                session.exec(delete(model))
            session.commit()

        destination = Destination(
            **DESTINATION,
            currency="USD",
            data_label=DATA_LABEL,
            source_name=SOURCE_NAME,
            seeded_at=datetime.now(timezone.utc),
        )
        session.add(destination)
        session.commit()
        session.refresh(destination)

        attractions: dict[str, Attraction] = {}
        for raw in ATTRACTIONS:
            attraction = Attraction(destination_id=destination.id, **raw)  # type: ignore[arg-type]
            session.add(attraction)
            session.commit()
            session.refresh(attraction)
            attractions[attraction.slug] = attraction

        periods = {period["key"]: period for period in PERIODS}
        expected = {(item["slug"], period["key"]) for item in ATTRACTIONS for period in PERIODS}
        if set(SIGNALS) != expected:
            missing = expected - set(SIGNALS)
            extra = set(SIGNALS) - expected
            raise RuntimeError(f"Signal grid is incomplete. missing={missing} extra={extra}")

        for (slug, period_key), figures in SIGNALS.items():
            search, crowd, weather, bookings, capacity = figures
            period = periods[period_key]
            for name, value in (
                ("search", search),
                ("crowd", crowd),
                ("weather", weather),
            ):
                if not 0 <= value <= 100:
                    raise RuntimeError(f"{slug} {period_key} {name} is outside 0–100")
            if bookings < 0 or capacity <= 0:
                raise RuntimeError(f"{slug} {period_key} has a bad booking figure")
            session.add(
                Signal(
                    attraction_id=attractions[slug].id,  # type: ignore[arg-type]
                    period_key=period_key,
                    period_start=period["start"],
                    period_end=period["end"],
                    period_label=period["label"],
                    season_note=period["note"],
                    search_interest=search,
                    crowd_level=crowd,
                    weather_score=weather,
                    bookings=bookings,
                    capacity=capacity,
                    data_label=DATA_LABEL,
                )
            )
        session.commit()
        return _summary(session, reset=reset)


def seed_if_empty() -> dict:
    return seed(reset=False)


def _summary(session: Session, reset: bool) -> dict:
    destination = session.exec(select(Destination)).one()
    rows = sort_rows(list_rows(session))
    gaps = [row for row in rows if row[2].classification == "gap"]
    lead = gaps[0] if gaps else None
    lead_label = None
    if lead:
        attraction, signal, score = lead
        lead_label = f"{attraction.name} · {signal.period_label} · score {score.score}"
    return {
        "reset": reset,
        "destination": f"{destination.name}, {destination.country}",
        "attractions": len(session.exec(select(Attraction)).all()),
        "signals": len(session.exec(select(Signal)).all()),
        "lead_gap": lead_label,
        "data_label": DATA_LABEL,
    }
