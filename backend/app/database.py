"""One SQLite file. The path can be overridden with DEMAND_OS_DB for tests."""

from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlmodel import Session, SQLModel, create_engine

from app import models  # noqa: F401 — register tables on SQLModel.metadata

_engines: dict[str, Engine] = {}


def sqlite_path() -> Path:
    override = os.environ.get("DEMAND_OS_DB")
    if override:
        return Path(override)
    return Path(__file__).resolve().parent.parent / "data" / "demandos.db"


def get_engine() -> Engine:
    path = sqlite_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    key = str(path)
    engine = _engines.get(key)
    if engine is None:
        engine = create_engine(
            f"sqlite:///{key}",
            connect_args={"check_same_thread": False},
        )

        @event.listens_for(engine, "connect")
        def _sqlite_pragmas(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()

        _engines[key] = engine
    return engine


def init_db() -> None:
    SQLModel.metadata.create_all(get_engine())


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session
