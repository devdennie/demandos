"""One SQLite file. The path can be overridden with DEMAND_OS_DB for tests.

Vercel can write only under /tmp, so a cold start seeds /tmp/demandos.db.
That file lasts for the life of the instance and is not shared with another.
"""

from __future__ import annotations

import os
import threading
from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlmodel import Session, SQLModel, create_engine

from app import models  # noqa: F401 — register tables on SQLModel.metadata

_engines: dict[str, Engine] = {}
_ready_paths: set[str] = set()
_ready_lock = threading.Lock()


def on_vercel() -> bool:
    return os.environ.get("VERCEL") == "1"


def vercel_db_path() -> Path:
    return Path("/tmp/demandos.db")


def sqlite_path() -> Path:
    override = os.environ.get("DEMAND_OS_DB")
    if override:
        return Path(override)
    if on_vercel():
        return vercel_db_path()
    return Path(__file__).resolve().parent.parent / "data" / "demandos.db"


def get_engine() -> Engine:
    path = sqlite_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    key = str(path)
    engine = _engines.get(key)
    if engine is None:
        ephemeral = on_vercel()
        if ephemeral:
            engine = create_engine(
                f"sqlite:///{key}",
                connect_args={"check_same_thread": False, "timeout": 5.0},
            )
        else:
            engine = create_engine(
                f"sqlite:///{key}",
                connect_args={"check_same_thread": False},
            )

        @event.listens_for(engine, "connect")
        def _sqlite_pragmas(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            if ephemeral:
                # DELETE avoids a WAL sidecar on the ephemeral disk.
                cursor.execute("PRAGMA journal_mode=DELETE")
                cursor.execute("PRAGMA busy_timeout=5000")
            else:
                cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()

        _engines[key] = engine
    return engine


def init_db() -> None:
    SQLModel.metadata.create_all(get_engine())


def ensure_ready() -> None:
    """Create tables and load the seed once per database path.

    Startup calls this, and so does the first request, in case the host never
    runs the FastAPI lifespan hook. An existing destination is left in place,
    so a warm instance keeps campaigns and bookings.
    """
    key = str(sqlite_path())
    if key in _ready_paths:
        return
    with _ready_lock:
        if key in _ready_paths:
            return
        init_db()
        from app.seeding import seed_if_empty

        seed_if_empty()
        _ready_paths.add(key)


def get_session() -> Iterator[Session]:
    ensure_ready()
    with Session(get_engine()) as session:
        yield session
