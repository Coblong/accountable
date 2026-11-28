"""Settings read from the environment.

DATABASE_URL chooses the database (the name Supabase uses later). Without it,
the app uses the SQLite file backend/data/vogo.db.
"""

import os
from datetime import date
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DEFAULT_DB_PATH = DATA_DIR / "vogo.db"


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if url:
        return url
    return f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"


def today() -> date:
    """The local date, or VOGO_TODAY (YYYY-MM-DD) when set, for tests."""
    pinned = os.environ.get("VOGO_TODAY")
    if pinned:
        return date.fromisoformat(pinned)
    return date.today()


def test_mode() -> bool:
    return os.environ.get("VOGO_TEST_MODE") == "1"
