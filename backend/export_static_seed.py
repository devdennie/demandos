"""Write the static-demo seed from the backend, so the two stay identical.

Run from ``backend/``::

    .venv/bin/python export_static_seed.py

``tests/test_static_seed.py`` fails if the written files drift from this module.
"""

from __future__ import annotations

import json
import os
from dataclasses import asdict
from pathlib import Path
from types import SimpleNamespace

from app.campaigns import CampaignContext, build_template_campaign
from app.constants import DATA_LABEL, SOURCE_NAME
from app.opportunities import sort_rows, thresholds, weights
from app.scoring import FORMULA, SignalInput, score_signal
from app.seeding import ATTRACTIONS, DESTINATION, PERIODS, SIGNALS

ROOT = Path(__file__).resolve().parents[1]
SEED_PATH = ROOT / "frontend" / "src" / "lib" / "demo" / "seed.json"
EXPECTED_PATH = ROOT / "frontend" / "test" / "fixtures" / "expected.json"
SEEDED_AT = "2026-10-01T08:00:00.000Z"


def _template_env() -> None:
    """Match a checkout with no model key, which is how the demo is meant to run."""
    os.environ["LLM_PROVIDER"] = "auto"
    os.environ.pop("OPENAI_API_KEY", None)
    os.environ.pop("ANTHROPIC_API_KEY", None)


def _heroes() -> list[dict]:
    from app.campaigns import _HERO

    rows = []
    for (slug, month), hero in _HERO.items():
        rows.append(
            {
                "slug": slug,
                "month": month,
                "audience": hero["audience"],
                "headline": hero["headline"],
                "body": hero["body"],
                "cta": hero["cta"],
                "offer": hero["offer"],
            }
        )
    rows.sort(key=lambda row: (row["slug"], row["month"]))
    return rows


def _seed() -> dict:
    return {
        "data_label": DATA_LABEL,
        "source_name": SOURCE_NAME,
        "seeded_at": SEEDED_AT,
        "formula": FORMULA,
        "weights": weights(),
        "thresholds": thresholds(),
        "destination": {
            **DESTINATION,
            "currency": "USD",
            "data_label": DATA_LABEL,
            "source_name": SOURCE_NAME,
            "seeded_at": SEEDED_AT,
        },
        "periods": [
            {
                "key": period["key"],
                "label": period["label"],
                "season_note": period["note"],
                "start": period["start"].isoformat(),
                "end": period["end"].isoformat(),
            }
            for period in PERIODS
        ],
        "attractions": ATTRACTIONS,
        "signals": [
            {
                "slug": slug,
                "period": period_key,
                "search": figures[0],
                "crowd": figures[1],
                "weather": figures[2],
                "bookings": figures[3],
                "capacity": figures[4],
            }
            for (slug, period_key), figures in _signal_pairs()
        ],
        "heroes": _heroes(),
    }


def _signal_pairs() -> list[tuple[tuple[str, str], tuple[int, int, int, int, int]]]:
    periods = [period["key"] for period in PERIODS]
    slugs = [item["slug"] for item in ATTRACTIONS]
    pairs = []
    for slug in slugs:
        for period_key in periods:
            pairs.append(((slug, period_key), SIGNALS[(slug, period_key)]))
    return pairs


def _expected(seed: dict) -> dict:
    attractions = {item["slug"]: item for item in seed["attractions"]}
    periods = {period["key"]: period for period in seed["periods"]}
    scores = []
    drafts = []
    sortable = []
    for signal in seed["signals"]:
        attraction = attractions[signal["slug"]]
        period = periods[signal["period"]]
        raw = SignalInput(
            signal["search"],
            signal["crowd"],
            signal["weather"],
            signal["bookings"],
            signal["capacity"],
        )
        scored = score_signal(raw)
        scores.append(
            {
                "slug": signal["slug"],
                "period": signal["period"],
                "input": {
                    "search_interest": signal["search"],
                    "crowd_level": signal["crowd"],
                    "weather_score": signal["weather"],
                    "bookings": signal["bookings"],
                    "capacity": signal["capacity"],
                },
                "search_interest": scored.search_interest,
                "crowd_level": scored.crowd_level,
                "weather_score": scored.weather_score,
                "bookings": scored.bookings,
                "capacity": scored.capacity,
                "booking_rate": scored.booking_rate,
                "intent_gap": scored.intent_gap,
                "experience_gap": scored.experience_gap,
                "saturation": scored.saturation,
                "intent_contribution": scored.intent_contribution,
                "experience_contribution": scored.experience_contribution,
                "score_exact": scored.score_exact,
                "score": scored.score,
                "classification": scored.classification,
                "headline_reason": scored.headline_reason,
                "reasons": scored.reasons,
            }
        )
        context = CampaignContext(
            destination_name=seed["destination"]["name"],
            country=seed["destination"]["country"],
            attraction_name=attraction["name"],
            attraction_slug=attraction["slug"],
            category=attraction["category"],
            place=attraction["place"],
            period_label=period["label"],
            month=int(period["key"].split("-")[1]),
            season_note=period["season_note"],
            search_interest=scored.search_interest,
            crowd_level=scored.crowd_level,
            weather_score=scored.weather_score,
            booking_rate=scored.booking_rate,
            bookings=scored.bookings,
            capacity=scored.capacity,
            intent_gap=scored.intent_gap,
            experience_gap=scored.experience_gap,
            saturation=scored.saturation,
            score=scored.score,
            classification=scored.classification,
            typical_booking_usd=float(attraction["typical_booking_usd"]),
            headline_reason=scored.headline_reason,
        )
        drafts.append({"context": asdict(context), "draft": asdict(build_template_campaign(context))})
        sortable.append(
            (
                SimpleNamespace(name=attraction["name"], slug=attraction["slug"]),
                SimpleNamespace(period_key=period["key"]),
                scored,
            )
        )
    ordered = []
    for attraction, signal, scored in sort_rows(sortable):
        ordered.append(
            {
                "key": f"{attraction.slug}--{signal.period_key}",
                "score": scored.score,
                "classification": scored.classification,
                "saturation": scored.saturation,
            }
        )
    return {"scores": scores, "drafts": drafts, "ordered": ordered}


def _write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> None:
    _template_env()
    seed = _seed()
    _write(SEED_PATH, seed)
    _write(EXPECTED_PATH, _expected(seed))
    print(f"Wrote {SEED_PATH.relative_to(ROOT)}")
    print(f"Wrote {EXPECTED_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
