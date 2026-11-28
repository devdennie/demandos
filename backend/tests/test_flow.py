"""End-to-end demo path with no model key: score, draft, launch, attribute, return."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv("DEMAND_OS_DB", str(tmp_path / "demandos.db"))
    monkeypatch.setenv("LLM_PROVIDER", "template")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


def test_seed_ranks_the_livingstone_story(client: TestClient) -> None:
    response = client.get("/api/opportunities")
    assert response.status_code == 200
    body = response.json()
    assert body["data_label"] == "Simulated demo data"
    assert body["weights"] == {"intent_gap": 0.62, "experience_gap": 0.38}

    gaps = [item["key"] for item in body["items"] if item["classification"] == "gap"]
    hotspots = [item["key"] for item in body["items"] if item["classification"] == "hotspot"]
    assert gaps == [
        "devils-pool--2026-10",
        "rhino-walk--2026-11",
        "livingstone-museum--2026-07",
        "zambezi-cruise--2026-03",
        "mukuni-village--2026-10",
    ]
    assert hotspots[0] == "victoria-falls--2026-08"
    assert "victoria-falls--2026-07" in hotspots
    assert "zambezi-cruise--2026-08" in hotspots
    assert len(body["items"]) == 36

    lead = body["items"][0]
    assert lead["score"] == 71
    assert lead["headline_reason"].startswith("Search interest is 92")


def test_full_loop_three_bookings_cross_into_profit(client: TestClient) -> None:
    created = client.post("/api/campaigns", json={"opportunity_key": "devils-pool--2026-10"})
    assert created.status_code == 200
    campaign = created.json()
    assert campaign["created"] is True
    assert campaign["generator"] == "template"
    assert campaign["channel"] == "Google Search"
    assert campaign["budget_usd"] == 700
    assert campaign["status"] == "draft"
    campaign_id = campaign["id"]

    again = client.post("/api/campaigns", json={"opportunity_key": "devils-pool--2026-10"})
    assert again.json()["created"] is False
    assert again.json()["id"] == campaign_id

    too_soon = client.post(f"/api/campaigns/{campaign_id}/bookings")
    assert too_soon.status_code == 400

    hotspot = client.post("/api/campaigns", json={"opportunity_key": "victoria-falls--2026-08"})
    assert hotspot.status_code == 400
    assert "hotspot" in hotspot.json()["detail"].lower()

    launched = client.post(f"/api/campaigns/{campaign_id}/launch")
    assert launched.status_code == 200
    assert launched.json()["status"] == "launched"
    assert launched.json()["spend_usd"] == 700
    assert launched.json()["roi_pct"] == -100

    for expected_parties in (1, 2, 3):
        booked = client.post(f"/api/campaigns/{campaign_id}/bookings")
        assert booked.status_code == 200
        body = booked.json()
        assert body["booking_count"] == expected_parties
        assert body["bookings"][-1]["attribution"] == "last_click"
        assert body["bookings"][-1]["guest_label"] == f"Simulated party {expected_parties}"
        assert body["bookings"][-1]["amount_usd"] == 320

    roi = client.get("/api/roi")
    assert roi.status_code == 200
    board = roi.json()
    assert board["attribution"] == "last_click"
    assert len(board["campaigns"]) == 1
    row = board["campaigns"][0]
    assert row["chart_label"] == "Devil's Pool · Oct"
    assert row["spend"] == 700
    assert row["revenue"] == 960
    assert row["roi_pct"] == 37.1
    assert row["roas"] == 1.37
    assert board["totals"]["roi_pct"] == 37.1


def test_signals_are_labelled_simulated(client: TestClient) -> None:
    response = client.get("/api/signals")
    assert response.status_code == 200
    body = response.json()
    assert body["data_label"] == "Simulated demo data"
    assert body["source_name"] == "Simulated source"
    assert len(body["signals"]) == 36
    assert len(body["attractions"]) == 6
    assert {signal["data_label"] for signal in body["signals"]} == {"Simulated demo data"}
    october_pool = next(
        signal
        for signal in body["signals"]
        if signal["attraction_slug"] == "devils-pool" and signal["period_key"] == "2026-10"
    )
    assert october_pool["search_interest"] == 92
    assert october_pool["bookings"] == 26
    assert october_pool["capacity"] == 140
