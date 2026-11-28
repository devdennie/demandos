"""Return maths for the ROI ledger. Last-click, one number per campaign."""

from __future__ import annotations

from app.scoring import round_half_up


def roi_percent(spend: float, revenue: float) -> float | None:
    if spend <= 0:
        return None
    return round_half_up((revenue - spend) / spend * 100, 1)


def roas(spend: float, revenue: float) -> float | None:
    """Dollars of attributed revenue per dollar spent."""
    if spend <= 0:
        return None
    return round_half_up(revenue / spend, 2)


def chart_label(attraction_name: str, period_label: str) -> str:
    short = {
        "Devil's Pool, Livingstone Island": "Devil's Pool",
        "Victoria Falls rainforest walk": "Falls walk",
        "Mosi-oa-Tunya rhino walk": "Rhino walk",
        "Zambezi sunset cruise": "Sunset cruise",
        "Livingstone Museum": "Museum",
        "Mukuni Village visit": "Mukuni",
    }.get(attraction_name, attraction_name)
    month = period_label.split()[0][:3]
    return f"{short} · {month}"
