"""Explainable opportunity scoring.

The score is arithmetic on purpose. A destination board should be able to
recompute it on paper.

    intent gap      = search interest − booking rate, floored at 0
    experience gap  = weather suitability − crowd level, floored at 0
    score           = 62% intent gap + 38% experience gap, rounded half up

Booking rate is confirmed bookings divided by monthly capacity.
Saturation is the average of crowd level and booking rate. At 75 or above
the period is a hotspot: full enough that more spend feeds a queue, not a gap.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

INTENT_WEIGHT = 0.62
EXPERIENCE_WEIGHT = 0.38
GAP_THRESHOLD = 48
WATCH_THRESHOLD = 28
HOTSPOT_SATURATION = 75

FORMULA = (
    "Opportunity score = 62% intent gap + 38% experience gap. "
    "Intent gap = search interest minus booking rate, floored at zero. "
    "Experience gap = weather suitability minus crowd level, floored at zero. "
    "Booking rate = confirmed bookings divided by monthly capacity. "
    "A period is a hotspot when saturation — the average of crowd level and "
    f"booking rate — is {HOTSPOT_SATURATION} or above. Hotspots are listed "
    "separately so budget is not added to a full house. "
    f"A score of {GAP_THRESHOLD} or more, below that saturation line, is a growth gap. "
    f"A score of {WATCH_THRESHOLD} to {GAP_THRESHOLD - 1} is a watch."
)


def round_half_up(value: float, places: int = 0) -> float:
    """Round half away from zero. Python's built-in round uses banker's rounding."""
    if places < 0:
        raise ValueError("places must be >= 0")
    factor = 10**places
    scaled = value * factor
    if scaled >= 0:
        rounded = math.floor(scaled + 0.5)
    else:
        rounded = -math.floor(-scaled + 0.5)
    if places == 0:
        return float(int(rounded))
    return rounded / factor


def _unit(value: float) -> int:
    return int(max(0, min(100, round_half_up(value))))


@dataclass(frozen=True)
class SignalInput:
    search_interest: int
    crowd_level: int
    weather_score: int
    bookings: int
    capacity: int


@dataclass(frozen=True)
class ScoreResult:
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


def score_signal(signal: SignalInput) -> ScoreResult:
    search = _unit(signal.search_interest)
    crowd = _unit(signal.crowd_level)
    weather = _unit(signal.weather_score)
    bookings = max(0, int(signal.bookings))
    capacity = max(0, int(signal.capacity))

    if capacity == 0:
        rate = 0
    else:
        rate = _unit(bookings / capacity * 100)

    intent = _unit(search - rate)
    experience = _unit(weather - crowd)
    saturation = _unit((crowd + rate) / 2)

    intent_contribution = INTENT_WEIGHT * intent
    experience_contribution = EXPERIENCE_WEIGHT * experience
    exact = intent_contribution + experience_contribution
    score = int(round_half_up(exact))
    score = max(0, min(100, score))

    if saturation >= HOTSPOT_SATURATION:
        classification = "hotspot"
    elif score >= GAP_THRESHOLD:
        classification = "gap"
    elif score >= WATCH_THRESHOLD:
        classification = "watch"
    else:
        classification = "steady"

    headline = _headline(
        search=search,
        rate=rate,
        weather=weather,
        crowd=crowd,
        classification=classification,
        intent=intent,
        experience=experience,
    )
    reasons = _reasons(
        search=search,
        crowd=crowd,
        weather=weather,
        bookings=bookings,
        capacity=capacity,
        rate=rate,
        intent=intent,
        experience=experience,
        saturation=saturation,
        exact=exact,
        score=score,
        classification=classification,
    )
    return ScoreResult(
        search_interest=search,
        crowd_level=crowd,
        weather_score=weather,
        bookings=bookings,
        capacity=capacity,
        booking_rate=rate,
        intent_gap=intent,
        experience_gap=experience,
        saturation=saturation,
        intent_contribution=round_half_up(intent_contribution, 1),
        experience_contribution=round_half_up(experience_contribution, 1),
        score_exact=round_half_up(exact, 1),
        score=score,
        classification=classification,
        headline_reason=headline,
        reasons=reasons,
    )


def _headline(
    *,
    search: int,
    rate: int,
    weather: int,
    crowd: int,
    classification: str,
    intent: int,
    experience: int,
) -> str:
    if classification == "hotspot":
        return "Bookings and crowds are already high. Further spend would feed a hotspot."
    if intent >= experience and intent >= 20:
        return f"Search interest is {search}, but only {rate}% of capacity is booked."
    if experience >= 20:
        return (
            f"Conditions score {weather} while crowds sit at {crowd}. "
            "The visit is ready and under-used."
        )
    if classification == "watch":
        return "A modest gap. Worth watching, not the first dollar."
    return "Demand and capacity are broadly in step."


def _reasons(
    *,
    search: int,
    crowd: int,
    weather: int,
    bookings: int,
    capacity: int,
    rate: int,
    intent: int,
    experience: int,
    saturation: int,
    exact: float,
    score: int,
    classification: str,
) -> list[str]:
    if classification == "hotspot":
        verdict = (
            f"Saturation {saturation} is at or above {HOTSPOT_SATURATION}, "
            "so this is a hotspot, not a growth target."
        )
    elif classification == "gap":
        verdict = (
            f"The score clears the gap line of {GAP_THRESHOLD}, and saturation is under "
            f"{HOTSPOT_SATURATION}, so this is a growth gap."
        )
    elif classification == "watch":
        verdict = (
            f"The score sits between {WATCH_THRESHOLD} and {GAP_THRESHOLD - 1}, "
            "so this is a watch, not a priority gap."
        )
    else:
        verdict = (
            f"The score is under {WATCH_THRESHOLD}, so demand and capacity are broadly in step."
        )

    return [
        (
            f"Intent gap is {intent}: search interest {search} minus booking rate {rate} "
            f"({bookings} bookings of capacity {capacity})."
        ),
        (
            f"Experience gap is {experience}: weather suitability {weather} "
            f"minus crowd level {crowd}."
        ),
        (
            f"Score is {score}: {INTENT_WEIGHT:.0%} of the intent gap plus "
            f"{EXPERIENCE_WEIGHT:.0%} of the experience gap "
            f"({exact:.1f} before rounding)."
        ),
        (
            f"Saturation is {saturation}: the average of crowd level {crowd} "
            f"and booking rate {rate}."
        ),
        verdict,
    ]
