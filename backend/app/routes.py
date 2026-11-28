"""HTTP surface for the four-step demo."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.campaigns import CampaignContext, generate_campaign, generator_status
from app.database import get_session
from app.metrics import chart_label, roi_percent, roas
from app.models import Attraction, Booking, Campaign, Destination, Signal
from app.opportunities import (
    campaign_index,
    formula,
    list_rows,
    opportunity_key,
    parse_opportunity_key,
    sort_rows,
    thresholds,
    weights,
)
from app.schemas import (
    AttractionOut,
    BookingOut,
    CampaignCreate,
    CampaignDetail,
    CampaignOut,
    CampaignWriteResult,
    Counts,
    DestinationOut,
    GeneratorStatus,
    OpportunitiesResponse,
    OpportunityOut,
    OverviewResponse,
    PeriodOut,
    RoiCampaign,
    RoiResponse,
    RoiTotals,
    SignalOut,
    SignalsResponse,
)

router = APIRouter()
SessionDep = Annotated[Session, Depends(get_session)]

ATTRIBUTION_NOTE = (
    "Last-click only. The whole booking value is credited to this campaign, "
    "which is treated as the guest's last touch. Earlier touches are not split. "
    "The ad platform and the booking are both simulated."
)


def _destination(session: Session) -> Destination:
    destination = session.exec(select(Destination)).first()
    if destination is None:
        raise HTTPException(status_code=503, detail="The demo database is empty. Run python seed.py.")
    return destination


def _opportunity_out(
    attraction: Attraction,
    signal: Signal,
    score,
    campaign: Campaign | None,
) -> OpportunityOut:
    assert attraction.id is not None
    return OpportunityOut(
        key=opportunity_key(attraction.slug, signal.period_key),
        attraction_slug=attraction.slug,
        attraction_name=attraction.name,
        category=attraction.category,
        place=attraction.place,
        summary=attraction.summary,
        period_key=signal.period_key,
        period_label=signal.period_label,
        period_start=signal.period_start,
        period_end=signal.period_end,
        season_note=signal.season_note,
        search_interest=score.search_interest,
        crowd_level=score.crowd_level,
        weather_score=score.weather_score,
        bookings=score.bookings,
        capacity=score.capacity,
        booking_rate=score.booking_rate,
        intent_gap=score.intent_gap,
        experience_gap=score.experience_gap,
        saturation=score.saturation,
        intent_contribution=score.intent_contribution,
        experience_contribution=score.experience_contribution,
        score_exact=score.score_exact,
        score=score.score,
        classification=score.classification,
        headline_reason=score.headline_reason,
        reasons=score.reasons,
        typical_booking_usd=attraction.typical_booking_usd,
        typical_party=attraction.typical_party,
        campaign_id=campaign.id if campaign else None,
        campaign_status=campaign.status if campaign else None,
    )


def _ranked(session: Session) -> list[OpportunityOut]:
    index = campaign_index(session)
    ranked = []
    for attraction, signal, score in sort_rows(list_rows(session)):
        key = opportunity_key(attraction.slug, signal.period_key)
        ranked.append(_opportunity_out(attraction, signal, score, index.get(key)))
    return ranked


def _find_opportunity(session: Session, key: str) -> OpportunityOut:
    try:
        slug, period_key = parse_opportunity_key(key)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="No opportunity with that key.") from exc
    for item in _ranked(session):
        if item.attraction_slug == slug and item.period_key == period_key:
            return item
    raise HTTPException(status_code=404, detail="No opportunity with that key.")


def _booking_totals(session: Session, campaign_id: int) -> tuple[float, int, list[Booking]]:
    bookings = session.exec(
        select(Booking).where(Booking.campaign_id == campaign_id).order_by(Booking.created_at)
    ).all()
    revenue = round(sum(booking.amount_usd for booking in bookings), 2)
    return revenue, len(bookings), list(bookings)


def _campaign_out(session: Session, campaign: Campaign) -> CampaignOut:
    assert campaign.id is not None
    revenue, count, _bookings = _booking_totals(session, campaign.id)
    spend = campaign.spend_usd or 0
    return CampaignOut(
        id=campaign.id,
        opportunity_key=campaign.opportunity_key,
        attraction_slug=campaign.attraction_slug,
        attraction_name=campaign.attraction_name,
        category=campaign.category,
        place=campaign.place,
        period_key=campaign.period_key,
        period_label=campaign.period_label,
        season_note=campaign.season_note,
        score=campaign.score,
        classification=campaign.classification,
        intent_gap=campaign.intent_gap,
        experience_gap=campaign.experience_gap,
        saturation=campaign.saturation,
        booking_rate=campaign.booking_rate,
        search_interest=campaign.search_interest,
        crowd_level=campaign.crowd_level,
        weather_score=campaign.weather_score,
        headline_reason=campaign.headline_reason,
        typical_booking_usd=campaign.typical_booking_usd,
        typical_party=campaign.typical_party,
        audience_segment=campaign.audience_segment,
        channel=campaign.channel,
        headline=campaign.headline,
        body=campaign.body,
        call_to_action=campaign.call_to_action,
        offer=campaign.offer,
        budget_usd=campaign.budget_usd,
        spend_usd=spend,
        status=campaign.status,
        generator=campaign.generator,
        generator_note=campaign.generator_note,
        rationale=campaign.rationale,
        created_at=campaign.created_at,
        launched_at=campaign.launched_at,
        revenue_usd=revenue,
        booking_count=count,
        roi_pct=roi_percent(spend, revenue),
        roas=roas(spend, revenue),
    )


def _roi_totals(session: Session) -> RoiTotals:
    campaigns = session.exec(select(Campaign).where(Campaign.status == "launched")).all()
    spend = round(sum(campaign.spend_usd or 0 for campaign in campaigns), 2)
    revenue = 0.0
    bookings = 0
    for campaign in campaigns:
        assert campaign.id is not None
        row_revenue, row_count, _ = _booking_totals(session, campaign.id)
        revenue += row_revenue
        bookings += row_count
    revenue = round(revenue, 2)
    return RoiTotals(
        spend=spend,
        revenue=revenue,
        bookings=bookings,
        roi_pct=roi_percent(spend, revenue),
        roas=roas(spend, revenue),
    )


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "demandos"}


@router.get("/overview", response_model=OverviewResponse)
def overview(session: SessionDep) -> OverviewResponse:
    destination = _destination(session)
    items = _ranked(session)
    gaps = [item for item in items if item.classification == "gap"]
    hotspots = [item for item in items if item.classification == "hotspot"]
    watches = [item for item in items if item.classification == "watch"]
    periods = {item.period_key for item in items}
    attractions = {item.attraction_slug for item in items}
    campaigns = session.exec(select(Campaign)).all()
    status = generator_status()
    return OverviewResponse(
        data_label=destination.data_label,
        destination=DestinationOut.model_validate(destination, from_attributes=True),
        generator=GeneratorStatus(**status),
        counts=Counts(
            attractions=len(attractions),
            periods=len(periods),
            signals=len(items),
            gaps=len(gaps),
            hotspots=len(hotspots),
            watches=len(watches),
            campaigns=len(campaigns),
        ),
        top_gap=gaps[0] if gaps else None,
        fullest_hotspot=hotspots[0] if hotspots else None,
        roi=_roi_totals(session),
        formula=formula(),
    )


@router.get("/signals", response_model=SignalsResponse)
def signals(session: SessionDep) -> SignalsResponse:
    destination = _destination(session)
    attractions = session.exec(select(Attraction).order_by(Attraction.name)).all()
    rows = list_rows(session)
    period_map: dict[str, PeriodOut] = {}
    signal_rows: list[SignalOut] = []
    for attraction, signal, score in rows:
        period_map[signal.period_key] = PeriodOut(
            key=signal.period_key,
            label=signal.period_label,
            season_note=signal.season_note,
            start=signal.period_start,
            end=signal.period_end,
        )
        signal_rows.append(
            SignalOut(
                attraction_slug=attraction.slug,
                attraction_name=attraction.name,
                category=attraction.category,
                place=attraction.place,
                period_key=signal.period_key,
                period_label=signal.period_label,
                period_start=signal.period_start,
                period_end=signal.period_end,
                season_note=signal.season_note,
                search_interest=signal.search_interest,
                crowd_level=signal.crowd_level,
                weather_score=signal.weather_score,
                bookings=signal.bookings,
                capacity=signal.capacity,
                booking_rate=score.booking_rate,
                data_label=signal.data_label,
            )
        )
    signal_rows.sort(key=lambda row: (row.period_start, row.attraction_name))
    periods = sorted(period_map.values(), key=lambda period: period.start)
    return SignalsResponse(
        data_label=destination.data_label,
        source_name=destination.source_name,
        seeded_at=destination.seeded_at,
        destination_name=destination.name,
        periods=periods,
        attractions=[AttractionOut.model_validate(item, from_attributes=True) for item in attractions],
        signals=signal_rows,
    )


@router.get("/opportunities", response_model=OpportunitiesResponse)
def opportunities(session: SessionDep) -> OpportunitiesResponse:
    destination = _destination(session)
    return OpportunitiesResponse(
        data_label=destination.data_label,
        formula=formula(),
        weights=weights(),
        thresholds=thresholds(),
        items=_ranked(session),
    )


@router.get("/opportunities/{key}", response_model=OpportunityOut)
def opportunity_detail(key: str, session: SessionDep) -> OpportunityOut:
    _destination(session)
    return _find_opportunity(session, key)


@router.post("/campaigns", response_model=CampaignWriteResult)
async def create_campaign(body: CampaignCreate, session: SessionDep) -> CampaignWriteResult:
    destination = _destination(session)
    item = _find_opportunity(session, body.opportunity_key)
    if item.classification == "hotspot":
        raise HTTPException(
            status_code=400,
            detail=(
                "This period is a hotspot. DemandOS will not draft a campaign "
                "that adds spend to a full attraction."
            ),
        )
    if item.classification == "steady":
        raise HTTPException(
            status_code=400,
            detail=(
                "This period is steady. Demand and crowds are broadly in step, "
                "so it is not a growth campaign."
            ),
        )
    existing = session.exec(
        select(Campaign).where(Campaign.opportunity_key == item.key)
    ).first()
    if existing:
        payload = _campaign_out(session, existing).model_dump()
        return CampaignWriteResult(**payload, created=False)

    context = CampaignContext(
        destination_name=destination.name,
        country=destination.country,
        attraction_name=item.attraction_name,
        attraction_slug=item.attraction_slug,
        category=item.category,
        place=item.place,
        period_label=item.period_label,
        month=int(item.period_key.split("-")[1]),
        season_note=item.season_note,
        search_interest=item.search_interest,
        crowd_level=item.crowd_level,
        weather_score=item.weather_score,
        booking_rate=item.booking_rate,
        bookings=item.bookings,
        capacity=item.capacity,
        intent_gap=item.intent_gap,
        experience_gap=item.experience_gap,
        saturation=item.saturation,
        score=item.score,
        classification=item.classification,
        typical_booking_usd=item.typical_booking_usd,
        headline_reason=item.headline_reason,
    )
    draft = await generate_campaign(context)
    campaign = Campaign(
        opportunity_key=item.key,
        attraction_id=_attraction_id(session, item.attraction_slug),
        attraction_slug=item.attraction_slug,
        attraction_name=item.attraction_name,
        category=item.category,
        place=item.place,
        period_key=item.period_key,
        period_label=item.period_label,
        period_start=item.period_start,
        period_end=item.period_end,
        season_note=item.season_note,
        score=item.score,
        classification=item.classification,
        intent_gap=item.intent_gap,
        experience_gap=item.experience_gap,
        saturation=item.saturation,
        booking_rate=item.booking_rate,
        search_interest=item.search_interest,
        crowd_level=item.crowd_level,
        weather_score=item.weather_score,
        headline_reason=item.headline_reason,
        typical_booking_usd=item.typical_booking_usd,
        typical_party=item.typical_party,
        audience_segment=draft.audience_segment,
        channel=draft.channel,
        headline=draft.headline,
        body=draft.body,
        call_to_action=draft.call_to_action,
        offer=draft.offer,
        budget_usd=draft.budget_usd,
        spend_usd=0,
        status="draft",
        generator=draft.generator,
        generator_note=draft.generator_note,
        rationale=draft.rationale,
        created_at=datetime.now(timezone.utc),
    )
    session.add(campaign)
    session.commit()
    session.refresh(campaign)
    payload = _campaign_out(session, campaign).model_dump()
    return CampaignWriteResult(**payload, created=True)


def _attraction_id(session: Session, slug: str) -> int:
    attraction = session.exec(select(Attraction).where(Attraction.slug == slug)).one()
    assert attraction.id is not None
    return attraction.id


@router.get("/campaigns", response_model=list[CampaignOut])
def list_campaigns(session: SessionDep) -> list[CampaignOut]:
    _destination(session)
    campaigns = session.exec(select(Campaign).order_by(Campaign.created_at)).all()
    return [_campaign_out(session, campaign) for campaign in campaigns]


@router.get("/campaigns/{campaign_id}", response_model=CampaignDetail)
def campaign_detail(campaign_id: int, session: SessionDep) -> CampaignDetail:
    campaign = session.get(Campaign, campaign_id)
    if campaign is None or campaign.id is None:
        raise HTTPException(status_code=404, detail="No campaign with that id.")
    _revenue, _count, bookings = _booking_totals(session, campaign.id)
    base = _campaign_out(session, campaign)
    return CampaignDetail(
        **base.model_dump(),
        bookings=[BookingOut.model_validate(booking, from_attributes=True) for booking in bookings],
    )


@router.post("/campaigns/{campaign_id}/launch", response_model=CampaignOut)
def launch_campaign(campaign_id: int, session: SessionDep) -> CampaignOut:
    campaign = session.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="No campaign with that id.")
    if campaign.status != "launched":
        campaign.status = "launched"
        campaign.spend_usd = float(campaign.budget_usd)
        campaign.launched_at = datetime.now(timezone.utc)
        session.add(campaign)
        session.commit()
        session.refresh(campaign)
    return _campaign_out(session, campaign)


@router.post("/campaigns/{campaign_id}/bookings", response_model=CampaignDetail)
def simulate_booking(campaign_id: int, session: SessionDep) -> CampaignDetail:
    campaign = session.get(Campaign, campaign_id)
    if campaign is None or campaign.id is None:
        raise HTTPException(status_code=404, detail="No campaign with that id.")
    if campaign.status != "launched":
        raise HTTPException(
            status_code=400,
            detail=(
                "Launch the campaign before recording a booking. "
                "Spend has to be on the books for the return to mean anything."
            ),
        )
    _revenue, count, _existing = _booking_totals(session, campaign.id)
    booking = Booking(
        campaign_id=campaign.id,
        attraction_id=campaign.attraction_id,
        party_size=campaign.typical_party,
        amount_usd=float(campaign.typical_booking_usd),
        guest_label=f"Simulated party {count + 1}",
        attribution="last_click",
        created_at=datetime.now(timezone.utc),
    )
    session.add(booking)
    session.commit()
    return campaign_detail(campaign.id, session)


@router.get("/roi", response_model=RoiResponse)
def roi(session: SessionDep) -> RoiResponse:
    destination = _destination(session)
    campaigns = session.exec(select(Campaign).order_by(Campaign.launched_at)).all()
    launched = [campaign for campaign in campaigns if campaign.status == "launched"]
    rows: list[RoiCampaign] = []
    for campaign in launched:
        assert campaign.id is not None
        base = _campaign_out(session, campaign)
        rows.append(
            RoiCampaign(
                id=campaign.id,
                name=campaign.attraction_name,
                chart_label=chart_label(campaign.attraction_name, campaign.period_label),
                period_label=campaign.period_label,
                channel=campaign.channel,
                status=campaign.status,
                spend=base.spend_usd,
                revenue=base.revenue_usd,
                bookings=base.booking_count,
                roi_pct=base.roi_pct,
                roas=base.roas,
                typical_booking_usd=campaign.typical_booking_usd,
                opportunity_key=campaign.opportunity_key,
            )
        )
    return RoiResponse(
        currency=destination.currency,
        data_label=destination.data_label,
        attribution="last_click",
        attribution_note=ATTRIBUTION_NOTE,
        totals=_roi_totals(session),
        campaigns=rows,
        draft_count=sum(1 for campaign in campaigns if campaign.status != "launched"),
    )
