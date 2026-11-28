"""The hosted API writes to /tmp. Local runs keep backend/data/demandos.db."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.database import _ready_paths, get_engine, sqlite_path


def test_sqlite_path_local_stays_in_backend_data(monkeypatch) -> None:
    monkeypatch.delenv("DEMAND_OS_DB", raising=False)
    monkeypatch.delenv("VERCEL", raising=False)
    path = sqlite_path()
    assert path.name == "demandos.db"
    assert path.parts[-2:] == ("data", "demandos.db")


def test_sqlite_path_on_vercel_is_tmp(monkeypatch) -> None:
    monkeypatch.delenv("DEMAND_OS_DB", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    assert sqlite_path() == Path("/tmp/demandos.db")


def test_explicit_db_path_wins_over_vercel(monkeypatch, tmp_path: Path) -> None:
    target = tmp_path / "override.db"
    monkeypatch.setenv("DEMAND_OS_DB", str(target))
    monkeypatch.setenv("VERCEL", "1")
    assert sqlite_path() == target


def test_vercel_cold_start_seeds_and_keeps_a_booking(monkeypatch, tmp_path: Path) -> None:
    db_path = tmp_path / "demandos.db"
    monkeypatch.delenv("DEMAND_OS_DB", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("LLM_PROVIDER", "template")
    monkeypatch.setattr("app.database.vercel_db_path", lambda: db_path)

    from app.main import app

    with TestClient(app) as client:
        overview = client.get("/api/overview")
        assert overview.status_code == 200
        body = overview.json()
        assert body["top_gap"]["key"] == "devils-pool--2026-10"
        assert body["top_gap"]["score"] == 71
        assert body["generator"]["mode"] == "template"

        created = client.post(
            "/api/campaigns",
            json={"opportunity_key": "devils-pool--2026-10"},
        )
        assert created.status_code == 200
        campaign = created.json()
        assert campaign["generator"] == "template"
        assert campaign["channel"] == "Google Search"
        assert campaign["budget_usd"] == 700
        campaign_id = campaign["id"]

        launched = client.post(f"/api/campaigns/{campaign_id}/launch")
        assert launched.status_code == 200
        assert launched.json()["spend_usd"] == 700

        booked = client.post(f"/api/campaigns/{campaign_id}/bookings")
        assert booked.status_code == 200
        assert booked.json()["booking_count"] == 1
        assert booked.json()["revenue_usd"] == 320

    assert db_path.exists()
    with get_engine().connect() as connection:
        mode = connection.execute(text("PRAGMA journal_mode")).scalar()
    assert mode == "delete"

    # A later startup on the same file must not wipe the booking.
    _ready_paths.clear()
    with TestClient(app) as client:
        detail = client.get(f"/api/campaigns/{campaign_id}")
        assert detail.status_code == 200
        assert detail.json()["booking_count"] == 1
        assert detail.json()["status"] == "launched"
