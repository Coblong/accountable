"""Start-up, configuration and the database settings (DAT-1, DAT-2, DAT-4)."""

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select, text

from app import config
from app.db import activities, contacts, deals, organizations
from app.main import create_app

REPO = Path(__file__).resolve().parents[2]


def test_first_start_creates_and_seeds(tmp_path):
    """DAT-2"""
    path = tmp_path / "fresh.db"
    assert not path.exists()
    with TestClient(create_app(f"sqlite:///{path.as_posix()}"), base_url="http://localhost") as client:
        assert path.exists()
        assert len(client.get("/api/organizations").json()) == 15


def test_restart_keeps_changes(tmp_path):
    """Stands in for 'still there after a restart'."""
    url = f"sqlite:///{(tmp_path / 'keep.db').as_posix()}"
    with TestClient(create_app(url), base_url="http://localhost") as client:
        org_id = client.post("/api/organizations", json={"name": "Kept Co"}).json()["id"]
        client.patch(f"/api/organizations/{org_id}", json={"industry": "Kept"})
    with TestClient(create_app(url), base_url="http://localhost") as client:
        org = client.get(f"/api/organizations/{org_id}").json()
        assert org["name"] == "Kept Co" and org["industry"] == "Kept"
        assert len(client.get("/api/organizations").json()) == 16


def test_foreign_keys_are_on(engine):
    """DAT-1"""
    with engine.connect() as conn:
        assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1


def test_delete_rules_work_through_constraints(client, engine, make):
    """ON DELETE rules are declared, so they hold even without the app's own statements."""
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(organization_id=org["id"], contact_id=contact["id"])
    make.activity(deal_id=deal["id"])
    with engine.begin() as conn:
        conn.execute(delete(organizations))
        assert conn.execute(select(contacts.c.organization_id)).scalar() is None
        conn.execute(delete(contacts))
        assert conn.execute(select(deals.c.contact_id)).scalar() is None
        conn.execute(delete(deals))
        assert conn.execute(select(func.count()).select_from(activities)).scalar() == 0


def test_meta(client):
    meta = client.get("/api/meta").json()
    assert [s["key"] for s in meta["stages"]] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert meta["stages"][2]["probability"] == 50
    assert [s["key"] for s in meta["statuses"]] == ["lead", "qualified", "customer"]
    assert "stage_change" in [k["key"] for k in meta["kinds"]]
    assert meta["today"] == "2026-11-27"


def test_reset_route_absent_without_test_mode(client):
    assert os.environ.get("VOGO_TEST_MODE") != "1"
    assert client.post("/api/test/reset").status_code == 404


def test_reset_route_in_test_mode(tmp_path, monkeypatch):
    monkeypatch.setenv("VOGO_TEST_MODE", "1")
    with TestClient(create_app(f"sqlite:///{(tmp_path / 'r.db').as_posix()}"), base_url="http://localhost") as client:
        client.post("/api/organizations", json={"name": "Temp"})
        assert client.post("/api/test/reset").status_code == 200
        names = [o["name"] for o in client.get("/api/organizations").json()]
        assert "Temp" not in names and len(names) == 15


def test_database_url_decides_the_database(monkeypatch, tmp_path):
    """DAT-4"""
    monkeypatch.delenv("DATABASE_URL", raising=False)
    assert config.database_url().endswith("backend/data/vogo.db")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///elsewhere.db")
    assert config.database_url() == "sqlite:///elsewhere.db"


def test_tests_never_use_vogo_db():
    """DAT-4: both conftest.py and playwright.config.ts point somewhere else."""
    assert "vogo.db" not in os.environ["DATABASE_URL"]
    playwright_config = (REPO / "playwright.config.ts").read_text()
    assert "DATABASE_URL" in playwright_config
    assert "vogo.db" not in playwright_config
    assert "vogo-e2e.db" in playwright_config


@pytest.mark.parametrize("pinned", ["2026-01-31"])
def test_today_can_be_pinned(monkeypatch, pinned):
    monkeypatch.setenv("VOGO_TODAY", pinned)
    assert config.today().isoformat() == pinned


@pytest.mark.parametrize("host", ["localhost", "localhost:8000", "127.0.0.1:8000"])
def test_local_hosts_are_served(client, host):
    assert client.get("/api/meta", headers={"Host": host}).status_code == 200


def test_other_hosts_are_refused(client):
    """A page on another site that points its own name at this machine (DNS rebinding)
    can't read or change the data."""
    assert client.get("/api/contacts", headers={"Host": "attacker.example:8000"}).status_code == 400
    assert client.delete("/api/organizations/1", headers={"Host": "attacker.example"}).status_code == 400
