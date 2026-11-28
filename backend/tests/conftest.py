"""Every test gets its own temporary database and a fixed today of 2026-11-27 (DAT-4)."""

import os
import tempfile
from datetime import date
from pathlib import Path

# Set before the app is imported, so nothing ever resolves to backend/data/vogo.db.
_IMPORT_DIR = Path(tempfile.mkdtemp(prefix="vogo-tests-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_IMPORT_DIR / 'import.db').as_posix()}"
os.environ["VOGO_TODAY"] = "2026-11-27"
os.environ.pop("VOGO_TEST_MODE", None)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import init_db, make_engine  # noqa: E402
from app.main import create_app  # noqa: E402

TODAY = date(2026, 11, 27)


@pytest.fixture
def db_url(tmp_path):
    return f"sqlite:///{(tmp_path / 'test.db').as_posix()}"


@pytest.fixture
def client(db_url):
    """An app on an empty database (tables, no sample data)."""
    engine = make_engine(db_url)
    init_db(engine)
    engine.dispose()
    app = create_app(db_url)
    with TestClient(app, base_url="http://localhost") as test_client:
        yield test_client


@pytest.fixture
def engine(client):
    return client.app.state.engine


@pytest.fixture
def seeded_client(db_url):
    """An app started on a database that doesn't exist yet, so it seeds itself."""
    app = create_app(db_url)
    with TestClient(app, base_url="http://localhost") as test_client:
        yield test_client


class Factory:
    def __init__(self, client: TestClient):
        self.client = client

    def _post(self, path: str, body: dict) -> dict:
        response = self.client.post(path, json=body)
        assert response.status_code == 201, response.text
        return response.json()

    def org(self, name="Lumen Labs", **kw):
        return self._post("/api/organizations", {"name": name, **kw})

    def contact(self, name="Priya Nair", **kw):
        return self._post("/api/contacts", {"name": name, **kw})

    def deal(self, name="MVP build", stage="new", value_pence=1_000_000, **kw):
        return self._post("/api/deals", {"name": name, "stage": stage, "value_pence": value_pence, **kw})

    def activity(self, description="Discovery call", kind="call", **kw):
        return self._post("/api/activities", {"kind": kind, "description": description, **kw})


@pytest.fixture
def make(client):
    return Factory(client)
