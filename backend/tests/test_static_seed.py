"""The static demo seed is generated from this backend. It must not drift."""

from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path

import pytest

from app.campaigns import CampaignContext, build_template_campaign
from app.constants import DATA_LABEL, SOURCE_NAME
from app.scoring import FORMULA, SignalInput, score_signal
from app.seeding import ATTRACTIONS, DESTINATION, PERIODS, SIGNALS
from export_static_seed import EXPECTED_PATH, SEED_PATH

REPO = Path(__file__).resolve().parents[2]


def _load(path: Path) -> dict:
    assert path.is_file(), f"Missing {path.relative_to(REPO)}. Run: python export_static_seed.py"
    return json.loads(path.read_text(encoding="utf-8"))


def test_seed_file_matches_the_backend_tables() -> None:
    from app.campaigns import _HERO
    from app.opportunities import weights as score_weights
    from app.scoring import GAP_THRESHOLD, HOTSPOT_SATURATION, WATCH_THRESHOLD

    seed = _load(SEED_PATH)
    assert seed["data_label"] == DATA_LABEL
    assert seed["source_name"] == SOURCE_NAME
    assert seed["formula"] == FORMULA
    assert seed["weights"] == score_weights()
    assert seed["thresholds"] == {
        "gap": GAP_THRESHOLD,
        "watch": WATCH_THRESHOLD,
        "hotspot_saturation": HOTSPOT_SATURATION,
    }
    for field in ("slug", "name", "country", "region", "summary"):
        assert seed["destination"][field] == DESTINATION[field]
    assert seed["destination"]["currency"] == "USD"

    assert [period["key"] for period in seed["periods"]] == [period["key"] for period in PERIODS]
    for exported, source in zip(seed["periods"], PERIODS, strict=True):
        assert exported["label"] == source["label"]
        assert exported["season_note"] == source["note"]
        assert exported["start"] == source["start"].isoformat()
        assert exported["end"] == source["end"].isoformat()

    assert seed["attractions"] == ATTRACTIONS
    exported_signals = {
        (row["slug"], row["period"]): (
            row["search"],
            row["crowd"],
            row["weather"],
            row["bookings"],
            row["capacity"],
        )
        for row in seed["signals"]
    }
    assert exported_signals == SIGNALS

    heroes = {(row["slug"], row["month"]): row for row in seed["heroes"]}
    assert set(heroes) == set(_HERO)
    for key, hero in _HERO.items():
        row = heroes[key]
        assert row["audience"] == hero["audience"]
        assert row["headline"] == hero["headline"]
        assert row["body"] == hero["body"]
        assert row["cta"] == hero["cta"]
        assert row["offer"] == hero["offer"]


def test_expected_scores_match_scoring(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LLM_PROVIDER", "auto")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    expected = _load(EXPECTED_PATH)

    october = next(
        row for row in expected["scores"] if row["slug"] == "devils-pool" and row["period"] == "2026-10"
    )
    assert october["score"] == 71
    assert october["search_interest"] == 92
    assert october["bookings"] == 26
    assert october["capacity"] == 140
    assert october["classification"] == "gap"

    august = next(
        row
        for row in expected["scores"]
        if row["slug"] == "victoria-falls" and row["period"] == "2026-08"
    )
    assert august["classification"] == "hotspot"

    for row in expected["scores"]:
        result = score_signal(SignalInput(**row["input"]))
        assert result.booking_rate == row["booking_rate"]
        assert result.intent_gap == row["intent_gap"]
        assert result.experience_gap == row["experience_gap"]
        assert result.saturation == row["saturation"]
        assert result.intent_contribution == row["intent_contribution"]
        assert result.experience_contribution == row["experience_contribution"]
        assert result.score_exact == row["score_exact"]
        assert result.score == row["score"]
        assert result.classification == row["classification"]
        assert result.headline_reason == row["headline_reason"]
        assert result.reasons == row["reasons"]


def test_expected_drafts_match_the_template(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LLM_PROVIDER", "auto")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    expected = _load(EXPECTED_PATH)
    october = next(
        row
        for row in expected["drafts"]
        if row["context"]["attraction_slug"] == "devils-pool" and row["context"]["month"] == 10
    )
    assert october["draft"]["headline"] == "The pool is open. The queues are not."
    assert october["draft"]["channel"] == "Google Search"
    assert october["draft"]["offer"] == "15% off weekday Devil's Pool departures in October."
    assert october["draft"]["budget_usd"] == 700
    assert october["draft"]["generator"] == "template"

    for row in expected["drafts"]:
        draft = build_template_campaign(CampaignContext(**row["context"]))
        assert asdict(draft) == row["draft"]

    assert expected["ordered"][0]["key"] == "devils-pool--2026-10"
    assert expected["ordered"][0]["score"] == 71
    hotspots = [row["key"] for row in expected["ordered"] if row["classification"] == "hotspot"]
    assert hotspots[0] == "victoria-falls--2026-08"
