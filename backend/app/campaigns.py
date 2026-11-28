"""Campaign drafts.

The template generator is deterministic: the same gap always produces the same
brief. If an OpenAI or Anthropic key is set, the API asks that model for the
same JSON shape and falls back to the template on any failure. The browser
never sees a key and never calls a model.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass

import httpx
from pydantic import BaseModel, Field

from app.scoring import round_half_up

PILOT_MIN = 400
PILOT_MAX = 1200


@dataclass(frozen=True)
class CampaignContext:
    destination_name: str
    country: str
    attraction_name: str
    attraction_slug: str
    category: str
    place: str
    period_label: str
    month: int
    season_note: str
    search_interest: int
    crowd_level: int
    weather_score: int
    booking_rate: int
    bookings: int
    capacity: int
    intent_gap: int
    experience_gap: int
    saturation: int
    score: int
    classification: str
    typical_booking_usd: float
    headline_reason: str


@dataclass(frozen=True)
class CampaignDraft:
    audience_segment: str
    channel: str
    headline: str
    body: str
    call_to_action: str
    offer: str
    budget_usd: int
    rationale: str
    generator: str
    generator_note: str


class _LlmPayload(BaseModel):
    audience_segment: str = Field(min_length=1)
    channel: str = Field(min_length=1)
    headline: str = Field(min_length=1)
    body: str = Field(min_length=1)
    call_to_action: str = Field(min_length=1)
    offer: str = Field(min_length=1)
    budget_usd: int
    rationale: str = Field(min_length=1)


def suggest_budget_usd(score: int) -> int:
    """Pilot budget from the score alone.

    A low ticket price is not given a larger budget, and a premium visit is
    not priced out of a test. The figure is a round number a board can approve
    in one line, sized so a handful of attributed bookings can prove or
    disprove it.
    """
    raw = 360 + max(0, score) * 5
    stepped = int(round_half_up(raw / 50) * 50)
    return max(PILOT_MIN, min(PILOT_MAX, stepped))


def snap_budget(value: float) -> int:
    stepped = int(round_half_up(value / 50) * 50)
    return max(PILOT_MIN, min(PILOT_MAX, stepped))


def choose_channel(ctx: CampaignContext) -> tuple[str, str]:
    if ctx.intent_gap >= 30 and ctx.search_interest >= 60 and ctx.intent_gap >= ctx.experience_gap:
        return (
            "Google Search",
            "People are already searching. Search ads meet them there, instead of "
            "a generic brand campaign spending the same dollar on someone who is not in market.",
        )
    if ctx.category in {"heritage", "culture"}:
        return (
            "Meta (Instagram & Facebook)",
            "This visit is not what most travellers type into a search box. A visual "
            "campaign with one concrete offer reaches people who would otherwise only see the Falls.",
        )
    return (
        "Meta (Instagram & Facebook)",
        "Conditions are ahead of the crowds. A short visual campaign sells this visit "
        "to travellers who are still choosing dates.",
    )


def generator_status() -> dict[str, str]:
    forced = os.environ.get("LLM_PROVIDER", "auto").strip().lower() or "auto"
    has_openai = bool(os.environ.get("OPENAI_API_KEY", "").strip())
    has_anthropic = bool(os.environ.get("ANTHROPIC_API_KEY", "").strip())

    if forced == "template" or forced not in {"auto", "openai", "anthropic", "template"}:
        mode = "template"
        note = "Campaigns are written by the built-in template generator. No model is called."
    elif forced == "openai":
        mode = "openai" if has_openai else "template"
        note = (
            "Campaigns are written with OpenAI (gpt-4o-mini), and fall back to the template if the call fails."
            if has_openai
            else "LLM_PROVIDER is openai, but OPENAI_API_KEY is empty. Using the template generator."
        )
    elif forced == "anthropic":
        mode = "anthropic" if has_anthropic else "template"
        note = (
            "Campaigns are written with Anthropic, and fall back to the template if the call fails."
            if has_anthropic
            else "LLM_PROVIDER is anthropic, but ANTHROPIC_API_KEY is empty. Using the template generator."
        )
    elif has_openai:
        mode = "openai"
        note = "Campaigns are written with OpenAI (gpt-4o-mini), and fall back to the template if the call fails."
    elif has_anthropic:
        mode = "anthropic"
        note = "Campaigns are written with Anthropic, and fall back to the template if the call fails."
    else:
        mode = "template"
        note = (
            "No LLM API key is set. Campaigns are written by the built-in template generator, "
            "which is deterministic and does not need a network call."
        )
    return {"mode": mode, "note": note}


def build_template_campaign(ctx: CampaignContext) -> CampaignDraft:
    channel, channel_reason = choose_channel(ctx)
    audience, headline, body, cta, offer = _copy(ctx)
    budget = suggest_budget_usd(ctx.score)
    rationale = (
        f"{ctx.headline_reason} {channel_reason} "
        f"Pilot budget is US${budget:,} for {ctx.period_label} only — a test, "
        "not a season-long brand campaign."
    )
    status = generator_status()
    if status["mode"] == "template":
        note = status["note"]
    else:
        note = "Built by the template generator."
    return CampaignDraft(
        audience_segment=audience,
        channel=channel,
        headline=headline,
        body=body,
        call_to_action=cta,
        offer=offer,
        budget_usd=budget,
        rationale=rationale,
        generator="template",
        generator_note=note,
    )


async def generate_campaign(ctx: CampaignContext) -> CampaignDraft:
    """Template, or a model with a guaranteed template fallback."""
    status = generator_status()
    template = build_template_campaign(ctx)
    if status["mode"] == "template":
        return template

    try:
        if status["mode"] == "openai":
            payload = await _openai_json(ctx)
            provider = "openai"
            model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
        else:
            payload = await _anthropic_json(ctx)
            provider = "anthropic"
            model = os.environ.get("ANTHROPIC_MODEL", "claude-3-5-haiku-latest")
        return _draft_from_payload(ctx, payload, provider, model)
    except Exception as exc:  # noqa: BLE001 — the demo must not die on a model error
        fallback = build_template_campaign(ctx)
        return CampaignDraft(
            audience_segment=fallback.audience_segment,
            channel=fallback.channel,
            headline=fallback.headline,
            body=fallback.body,
            call_to_action=fallback.call_to_action,
            offer=fallback.offer,
            budget_usd=fallback.budget_usd,
            rationale=fallback.rationale,
            generator="template",
            generator_note=(
                f"The {status['mode']} call failed ({type(exc).__name__}). "
                "Fell back to the template generator so the draft could still be made."
            ),
        )


def _draft_from_payload(
    ctx: CampaignContext,
    raw: dict,
    provider: str,
    model: str,
) -> CampaignDraft:
    parsed = _LlmPayload.model_validate(raw)
    budget = snap_budget(parsed.budget_usd)
    note = f"Written by {provider} ({model})."
    if budget != parsed.budget_usd:
        note += f" Budget was brought into the pilot range of US${PILOT_MIN}–US${PILOT_MAX}."
    return CampaignDraft(
        audience_segment=_clip(parsed.audience_segment, 400),
        channel=_clip(parsed.channel, 60),
        headline=_clip(parsed.headline, 90),
        body=_clip(parsed.body, 600),
        call_to_action=_clip(parsed.call_to_action, 40),
        offer=_clip(parsed.offer, 180),
        budget_usd=budget,
        rationale=_clip(parsed.rationale, 800),
        generator=provider,
        generator_note=note,
    )


def _clip(value: str, limit: int) -> str:
    text = " ".join(value.split())
    if not text:
        raise ValueError("Model returned an empty campaign field")
    if len(text) <= limit:
        return text
    trimmed = text[: limit - 1].rsplit(" ", 1)[0]
    return trimmed if trimmed else text[:limit]


_SYSTEM = (
    "You write one tourism campaign for a destination board. "
    "British English. Short sentences. No hype, and do not use the words "
    "unlock, elevate, seamless, world-class, or cutting-edge. "
    "The campaign must sell the named attraction in the named month only, "
    "to fill a demand gap. Do not advertise a month that is already full. "
    "Return a single JSON object with keys: audience_segment, channel, headline, "
    "body, call_to_action, offer, budget_usd, rationale. "
    "channel must be either 'Google Search' or 'Meta (Instagram & Facebook)'. "
    "budget_usd is an integer pilot budget between 400 and 1200, a multiple of 50. "
    "headline under 80 characters. body under 320 characters. "
    "rationale explains the channel and the offer using the figures provided."
)


def _user_prompt(ctx: CampaignContext) -> str:
    return (
        f"Destination: {ctx.destination_name}, {ctx.country}.\n"
        f"Attraction: {ctx.attraction_name} ({ctx.place}). Category: {ctx.category}.\n"
        f"Period: {ctx.period_label}. {ctx.season_note}\n"
        f"Search interest: {ctx.search_interest}. Crowd level: {ctx.crowd_level}. "
        f"Weather suitability: {ctx.weather_score}.\n"
        f"Bookings: {ctx.bookings} of capacity {ctx.capacity} "
        f"(booking rate {ctx.booking_rate}%).\n"
        f"Intent gap: {ctx.intent_gap}. Experience gap: {ctx.experience_gap}. "
        f"Saturation: {ctx.saturation}. Opportunity score: {ctx.score}. "
        f"Class: {ctx.classification}.\n"
        f"Reading: {ctx.headline_reason}\n"
        f"Typical booking value: US${ctx.typical_booking_usd:.0f}.\n"
        "Write the campaign."
    )


async def _openai_json(ctx: CampaignContext) -> dict:
    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
    key = os.environ["OPENAI_API_KEY"].strip()
    payload = {
        "model": model,
        "temperature": 0.3,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": _SYSTEM},
            {"role": "user", "content": _user_prompt(ctx)},
        ],
    }
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}"},
            json=payload,
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
    return _load_json(content)


async def _anthropic_json(ctx: CampaignContext) -> dict:
    model = os.environ.get("ANTHROPIC_MODEL", "claude-3-5-haiku-latest")
    key = os.environ["ANTHROPIC_API_KEY"].strip()
    payload = {
        "model": model,
        "max_tokens": 800,
        "temperature": 0.3,
        "system": _SYSTEM,
        "messages": [{"role": "user", "content": _user_prompt(ctx)}],
    }
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json=payload,
        )
        response.raise_for_status()
        blocks = response.json()["content"]
        text = "".join(block.get("text", "") for block in blocks if block.get("type") == "text")
    return _load_json(text)


def _load_json(content: str) -> dict:
    text = content.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1]
        text = text.rsplit("```", 1)[0]
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("Model did not return a JSON object")
    return data


# Hand-written briefs for the five gaps the seed is built around.
# Anything else is composed from the figures so it stays true.
_HERO: dict[tuple[str, int], dict[str, str]] = {
    ("devils-pool", 10): {
        "audience": (
            "Adults 25–44 in South Africa, the United Kingdom, and Germany who searched "
            "for Devil's Pool or Victoria Falls in the last 21 days and have not booked a Zambia stay."
        ),
        "headline": "The pool is open. The queues are not.",
        "body": (
            "In October the Zambezi drops and Livingstone Island takes small groups out to Devil's Pool. "
            "Search interest is high, and most weekday slots are still open — the swim at the lip, "
            "without the August queue."
        ),
        "cta": "Hold a weekday slot",
        "offer": "15% off weekday Devil's Pool departures in October.",
    },
    ("rhino-walk", 11): {
        "audience": (
            "Wildlife travellers aged 30–55 in South Africa, the United Kingdom, and the United States "
            "who searched for a Victoria Falls safari or a walking safari in Zambia in the last 30 days."
        ),
        "headline": "The rhinos are here. The crowds left in August.",
        "body": (
            "November in Mosi-oa-Tunya is hot, dry, and quiet. The white rhino walk still goes out "
            "each morning. Travellers search for it, then book the viewpoint and leave the park half empty."
        ),
        "cta": "Book the morning walk",
        "offer": "Weekday rhino walk with a picnic, at the standard walk price.",
    },
    ("livingstone-museum", 7): {
        "audience": (
            "Travellers already planning a July Victoria Falls trip, plus visitors in Livingstone "
            "this month, who have not engaged with the museum."
        ),
        "headline": "Everyone is at the Falls. The museum is not.",
        "body": (
            "July fills the rainforest walk. In the town centre, the Livingstone Museum — archaeology "
            "and the story of the Falls — stays quiet in clear weather. A same-day offer turns a "
            "peak-season visitor into a second, uncrowded hour."
        ),
        "cta": "Add the museum today",
        "offer": "Same-day museum entry free with a Falls walk ticket.",
    },
    ("zambezi-cruise", 3): {
        "audience": (
            "Travellers in South Africa and Europe searching Victoria Falls during the green season, "
            "who have not bought a cruise."
        ),
        "headline": "High water, empty deck, same sunset.",
        "body": (
            "March is green season. The Zambezi is full, the sunset cruise still runs, and most of "
            "the seats stay open. People search the Falls and forget the river above them."
        ),
        "cta": "Take the March sunset",
        "offer": "Second guest half price on the March sunset cruise.",
    },
    ("mukuni-village", 10): {
        "audience": (
            "Couples and small groups aged 25–50 planning a Victoria Falls trip who spend time "
            "with culture and community travel content."
        ),
        "headline": "The hour most Victoria Falls itineraries skip.",
        "body": (
            "October is low water and mid-week Livingstone is easy. Mukuni Village is a guided hour "
            "in the community that most bookings never add. Interest is real. The diary is not full."
        ),
        "cta": "Reserve the village morning",
        "offer": "Village visit with lunch when booked seven days ahead.",
    },
}


def _copy(ctx: CampaignContext) -> tuple[str, str, str, str, str]:
    hero = _HERO.get((ctx.attraction_slug, ctx.month))
    if hero:
        return hero["audience"], hero["headline"], hero["body"], hero["cta"], hero["offer"]
    return _composed(ctx)


def _composed(ctx: CampaignContext) -> tuple[str, str, str, str, str]:
    month = ctx.period_label
    audience = (
        f"Travellers already searching for {ctx.destination_name} or Victoria Falls "
        f"who have not booked {ctx.attraction_name} in {month}."
    )
    if ctx.attraction_slug == "devils-pool" and ctx.month not in {8, 9, 10, 11, 12, 1}:
        headline = "Devil's Pool is closed this month. Do not sell the swim."
        body = (
            f"{ctx.season_note} Search still mentions the pool, but the boats are not running a swim. "
            "Point that interest at a visit that is actually open, or wait for low water."
        )
        offer = "No swim offer while the pool is closed."
        cta = "See what is open"
        return audience, headline, body, cta, offer

    if ctx.intent_gap >= ctx.experience_gap:
        headline = f"Demand for {ctx.attraction_name} is ahead of the diary."
        body = (
            f"In {month}, search interest is {ctx.search_interest} and the booking rate is "
            f"{ctx.booking_rate}%. This campaign speaks only to people already looking, with one offer "
            "for this visit, instead of another generic Victoria Falls ad."
        )
        offer = f"A {month} rate for {ctx.attraction_name}, mid-week only."
        cta = "Check mid-week dates"
    else:
        headline = f"{ctx.attraction_name} is ready. It is not busy."
        body = (
            f"In {month}, conditions score {ctx.weather_score} and crowds sit at {ctx.crowd_level}. "
            "The visit can take more guests. This campaign sells that specific hour, not the "
            "peak-season viewpoint."
        )
        offer = f"A {month} add-on: {ctx.attraction_name}, booked with any Falls stay."
        cta = "Add this visit"
    return audience, headline, body, cta, offer
