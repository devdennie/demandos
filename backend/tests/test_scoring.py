"""The score is the product. These tests pin the arithmetic a board can recompute."""

from app.scoring import (
    EXPERIENCE_WEIGHT,
    GAP_THRESHOLD,
    HOTSPOT_SATURATION,
    INTENT_WEIGHT,
    WATCH_THRESHOLD,
    SignalInput,
    round_half_up,
    score_signal,
)


def test_weights_sum_to_one() -> None:
    assert INTENT_WEIGHT + EXPERIENCE_WEIGHT == 1


def test_half_rounds_away_from_zero() -> None:
    assert round_half_up(0.5) == 1
    assert round_half_up(1.5) == 2
    assert round_half_up(2.5) == 3
    assert round_half_up(-1.5) == -2
    assert round_half_up(70.72) == 71
    assert round_half_up(37.142, 1) == 37.1


def test_intent_gap_is_search_minus_booking_rate_floored_at_zero() -> None:
    behind = score_signal(SignalInput(40, 10, 40, 80, 100))
    assert behind.booking_rate == 80
    assert behind.intent_gap == 0

    ahead = score_signal(SignalInput(92, 28, 95, 26, 140))
    assert ahead.booking_rate == 19
    assert ahead.intent_gap == 73


def test_experience_gap_is_weather_minus_crowds_floored_at_zero() -> None:
    quiet = score_signal(SignalInput(92, 28, 95, 26, 140))
    assert quiet.experience_gap == 67

    packed = score_signal(SignalInput(90, 93, 86, 100, 100))
    assert packed.experience_gap == 0


def test_october_devils_pool_is_a_gap_with_a_recomputable_score() -> None:
    result = score_signal(SignalInput(92, 28, 95, 26, 140))
    assert result.classification == "gap"
    assert result.intent_gap == 73
    assert result.experience_gap == 67
    assert result.saturation == 24
    # 0.62 * 73 + 0.38 * 67 = 70.72, which rounds to 71.
    assert result.score_exact == 70.7
    assert result.score == 71
    assert result.score >= GAP_THRESHOLD
    assert "search interest 92 minus booking rate 19" in result.reasons[0]
    assert "71" in result.reasons[2]


def test_august_falls_is_a_hotspot() -> None:
    result = score_signal(SignalInput(98, 93, 86, 410, 420))
    assert result.booking_rate == 98
    assert result.saturation == 96
    assert result.saturation >= HOTSPOT_SATURATION
    assert result.classification == "hotspot"
    assert result.score == 0
    assert "hotspot" in result.headline_reason.lower()


def test_a_saturated_period_cannot_outrank_a_real_gap() -> None:
    saturated = score_signal(SignalInput(100, 100, 100, 100, 100))
    gap = score_signal(SignalInput(92, 28, 95, 26, 140))
    assert saturated.classification == "hotspot"
    assert gap.classification == "gap"
    assert gap.score > saturated.score


def test_closed_pool_is_not_a_growth_gap() -> None:
    # March: almost no search, pool unsuitable, diary empty.
    # Emptiness alone must not look like an opportunity.
    result = score_signal(SignalInput(22, 5, 12, 4, 80))
    assert result.classification == "steady"
    assert result.score < WATCH_THRESHOLD


def test_score_stays_inside_0_to_100_when_inputs_are_wild() -> None:
    high = score_signal(SignalInput(250, -20, 180, 0, 10))
    assert 0 <= high.score <= 100
    assert 0 <= high.search_interest <= 100
    assert high.crowd_level == 0

    empty_capacity = score_signal(SignalInput(80, 10, 80, 5, 0))
    assert empty_capacity.booking_rate == 0
    assert 0 <= empty_capacity.score <= 100


def test_museum_july_is_an_experience_gap() -> None:
    result = score_signal(SignalInput(55, 14, 91, 30, 220))
    assert result.classification == "gap"
    assert result.experience_gap > result.intent_gap
    assert "under-used" in result.headline_reason
