"""Template campaigns stay put: same gap, same brief, no network."""

import pytest

from app.campaigns import (
    CampaignContext,
    build_template_campaign,
    choose_channel,
    generator_status,
    suggest_budget_usd,
)
from app.scoring import SignalInput, score_signal


def _context(**overrides: object) -> CampaignContext:
    scored = score_signal(SignalInput(92, 28, 95, 26, 140))
    base = dict(
        destination_name="Livingstone",
        country="Zambia",
        attraction_name="Devil's Pool, Livingstone Island",
        attraction_slug="devils-pool",
        category="nature",
        place="Livingstone Island",
        period_label="October 2026",
        month=10,
        season_note="Low water. Devil's Pool is open.",
        search_interest=scored.search_interest,
        crowd_level=scored.crowd_level,
        weather_score=scored.weather_score,
        booking_rate=scored.booking_rate,
        bookings=26,
        capacity=140,
        intent_gap=scored.intent_gap,
        experience_gap=scored.experience_gap,
        saturation=scored.saturation,
        score=scored.score,
        classification=scored.classification,
        typical_booking_usd=320,
        headline_reason=scored.headline_reason,
    )
    base.update(overrides)
    return CampaignContext(**base)  # type: ignore[arg-type]


def test_template_is_deterministic() -> None:
    first = build_template_campaign(_context())
    second = build_template_campaign(_context())
    assert first == second


def test_october_pool_is_a_search_campaign_with_a_pilot_budget() -> None:
    draft = build_template_campaign(_context())
    assert draft.channel == "Google Search"
    assert draft.headline == "The pool is open. The queues are not."
    assert draft.budget_usd == 700
    assert draft.budget_usd % 50 == 0
    assert "October" in draft.offer
    assert draft.generator == "template"
    assert "weekday" in draft.call_to_action.lower()


def test_museum_july_uses_meta_because_the_gap_is_not_search_led() -> None:
    scored = score_signal(SignalInput(55, 14, 91, 30, 220))
    ctx = _context(
        attraction_name="Livingstone Museum",
        attraction_slug="livingstone-museum",
        category="heritage",
        place="Town centre",
        period_label="July 2026",
        month=7,
        search_interest=scored.search_interest,
        crowd_level=scored.crowd_level,
        weather_score=scored.weather_score,
        booking_rate=scored.booking_rate,
        bookings=30,
        capacity=220,
        intent_gap=scored.intent_gap,
        experience_gap=scored.experience_gap,
        saturation=scored.saturation,
        score=scored.score,
        classification=scored.classification,
        typical_booking_usd=48,
        headline_reason=scored.headline_reason,
    )
    channel, _reason = choose_channel(ctx)
    assert channel.startswith("Meta")
    draft = build_template_campaign(ctx)
    assert draft.headline == "Everyone is at the Falls. The museum is not."


def test_budget_is_a_bounded_multiple_of_fifty() -> None:
    for score in (0, 28, 48, 71, 100, 400):
        budget = suggest_budget_usd(score)
        assert 400 <= budget <= 1200
        assert budget % 50 == 0


def test_closed_pool_copy_does_not_sell_the_swim() -> None:
    draft = build_template_campaign(_context(month=3, period_label="March 2026", attraction_slug="devils-pool"))
    assert "closed" in draft.headline.lower()
    assert "15% off" not in draft.offer


def test_missing_keys_resolve_to_the_template(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setenv("LLM_PROVIDER", "auto")
    status = generator_status()
    assert status["mode"] == "template"
    assert "template" in status["note"].lower()
