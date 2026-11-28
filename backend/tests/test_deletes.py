import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import deletes
from app.db import activities


def count_activities(engine):
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(activities)).scalar_one()


@pytest.fixture
def world(client, make):
    """An organisation with two contacts and two deals, and activities of every kind of link."""
    org = make.org("Lumen Labs")
    ada = make.contact("Ada", organization_id=org["id"])
    ben = make.contact("Ben", organization_id=org["id"])
    deal = make.deal("MVP build", stage="new", organization_id=org["id"], contact_id=ada["id"])
    other = make.deal("Retainer", stage="new", organization_id=org["id"], contact_id=ben["id"])
    make.activity("Ada only 1", contact_id=ada["id"])
    make.activity("Ada only 2", contact_id=ada["id"])
    make.activity("On the deal", deal_id=deal["id"])  # takes Ada as contact
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0})  # stage change, Ada
    make.activity("Ben only", contact_id=ben["id"])
    return {"org": org, "ada": ada, "ben": ben, "deal": deal, "other": other}


def test_organisation_impact_and_delete(client, world):
    """DEL-1"""
    org_id = world["org"]["id"]
    impact = client.get(f"/api/organizations/{org_id}/delete-impact").json()
    assert impact == {"name": "Lumen Labs", "contacts": 2, "deals": 2}
    assert client.delete(f"/api/organizations/{org_id}").json() == impact

    assert client.get(f"/api/organizations/{org_id}").status_code == 404
    ada = client.get(f"/api/contacts/{world['ada']['id']}").json()
    assert ada["organization"] is None
    deal = client.get(f"/api/deals/{world['deal']['id']}").json()
    assert deal["organization"] is None
    assert len(client.get("/api/contacts").json()) == 2
    assert len(client.get("/api/deals").json()) == 2


def test_contact_impact_and_delete(client, engine, world):
    """DEL-2"""
    ada_id = world["ada"]["id"]
    impact = client.get(f"/api/contacts/{ada_id}/delete-impact").json()
    assert impact["activities"] == 2  # the two contact-only ones
    assert impact["deals"] == 1
    assert impact["deal_activities_kept"] == 2

    before = count_activities(engine)
    client.delete(f"/api/contacts/{ada_id}")
    assert count_activities(engine) == before - impact["activities"]

    deal = client.get(f"/api/deals/{world['deal']['id']}").json()
    assert deal["contact"] is None  # no main contact
    descriptions = [a["description"] for a in deal["timeline"]]
    assert "On the deal" in descriptions and "Moved from New to Qualified" in descriptions
    assert all(a["contact"] is None for a in deal["timeline"])  # kept, with no contact
    ben = client.get(f"/api/contacts/{world['ben']['id']}").json()
    assert [a["description"] for a in ben["timeline"]] == ["Ben only"]


def test_deal_impact_and_delete(client, engine, world):
    """DEL-3"""
    deal_id = world["deal"]["id"]
    impact = client.get(f"/api/deals/{deal_id}/delete-impact").json()
    assert impact == {"name": "MVP build", "activities": 2}
    before = count_activities(engine)
    client.delete(f"/api/deals/{deal_id}")
    assert count_activities(engine) == before - 2
    ada = client.get(f"/api/contacts/{world['ada']['id']}").json()
    assert [a["description"] for a in ada["timeline"]] == ["Ada only 2", "Ada only 1"]


def test_deleting_a_deal_renumbers_its_column(client, make):
    a = make.deal("A")
    make.deal("B")
    make.deal("C")
    # Column is C, B, A. Delete B.
    b = [d for d in client.get("/api/deals").json() if d["name"] == "B"][0]
    client.delete(f"/api/deals/{b['id']}")
    rows = [(d["name"], d["position"]) for d in client.get("/api/deals").json()]
    assert rows == [("C", 0), ("A", 1)]
    assert a["id"]


def test_delete_that_fails_part_way_changes_nothing(client, engine, world, monkeypatch):
    """DEL-5"""

    def fail(*_args, **_kwargs):
        raise RuntimeError("disk full")

    monkeypatch.setattr(deletes, "_delete_row", fail)
    before = count_activities(engine)
    with TestClient(client.app, raise_server_exceptions=False, base_url="http://localhost") as failing:
        assert failing.delete(f"/api/contacts/{world['ada']['id']}").status_code == 500
    assert count_activities(engine) == before
    deal = client.get(f"/api/deals/{world['deal']['id']}").json()
    assert deal["contact"]["id"] == world["ada"]["id"]
