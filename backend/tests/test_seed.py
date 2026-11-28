"""The seeded database against SMP-1 to SMP-5 and DAT-3."""

import os
import subprocess
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

from conftest import TODAY
from sqlalchemy import select

from app.db import activities, contacts, deals, init_db, make_engine, organizations
from app.rules import follow_up_state, is_late
from app.seed import reset, seed
from app.stages import STAGE_KEYS

BACKEND = Path(__file__).resolve().parent.parent


def rows(engine, table):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(table).order_by(table.c.id)).mappings()]


def without_ids(items, *drop):
    return [{k: v for k, v in item.items() if k not in drop} for item in items]


def test_organisations_and_contacts(seeded_client):
    """SMP-1, SMP-2"""
    engine = seeded_client.app.state.engine
    assert len(rows(engine, organizations)) == 15
    people = rows(engine, contacts)
    assert len(people) == 40
    assert Counter(p["status"] for p in people) == {"lead": 15, "qualified": 13, "customer": 12}
    assert 6 <= sum(1 for p in people if p["organization_id"] is None) <= 10


def test_deals(seeded_client):
    """SMP-3"""
    engine = seeded_client.app.state.engine
    all_deals = rows(engine, deals)
    assert len(all_deals) == 30
    by_stage = Counter(d["stage"] for d in all_deals)
    assert all(by_stage[stage] >= 3 for stage in STAGE_KEYS)
    assert all(300_000 <= d["value_pence"] <= 6_000_000 for d in all_deals)
    won_this_month = [
        d for d in all_deals if d["stage"] == "won" and (d["close_date"].year, d["close_date"].month) == (TODAY.year, TODAY.month)
    ]
    assert won_this_month
    assert sum(1 for d in all_deals if is_late(d, TODAY)) == 3

    year_ago = date(TODAY.year - 1, TODAY.month, 1)
    for d in all_deals:
        if d["stage"] in ("won", "lost"):
            assert year_ago <= d["close_date"] <= TODAY
        elif d["close_date"] and not is_late(d, TODAY):
            assert d["close_date"] <= TODAY + timedelta(days=123)

    # Positions in each column are 0 to n-1.
    for stage in STAGE_KEYS:
        positions = sorted(d["position"] for d in all_deals if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_activities(seeded_client):
    """SMP-4"""
    engine = seeded_client.app.state.engine
    all_activities = rows(engine, activities)
    assert 110 <= len(all_activities) <= 130
    assert all(a["occurred_on"] <= TODAY for a in all_activities)
    assert all(a["contact_id"] or a["deal_id"] for a in all_activities)

    stage_by_deal = {d["id"]: d["stage"] for d in rows(engine, deals)}
    changes: dict[int, list[dict]] = {}
    for a in all_activities:
        if a["kind"] == "stage_change":
            changes.setdefault(a["deal_id"], []).append(a)
    labels = {"new": "New", "qualified": "Qualified", "proposal": "Proposal", "negotiation": "Negotiation", "won": "Won", "lost": "Lost"}
    for deal_id, stage in stage_by_deal.items():
        entries = sorted(changes.get(deal_id, []), key=lambda a: (a["occurred_on"], a["created_at"]))
        if stage == "new":
            assert not entries
        else:
            assert entries[-1]["description"].endswith(f"to {labels[stage]}")

    states = Counter(follow_up_state(a, TODAY) for a in all_activities)
    assert states["overdue"] == 5
    assert states["upcoming"] == 6
    assert states["later"] >= 2
    assert sum(1 for a in all_activities if a["follow_up_on"] and a["follow_up_done"]) >= 2


def test_same_day_gives_same_records(tmp_path):
    """SMP-5"""
    results = []
    for name in ("one.db", "two.db"):
        engine = make_engine(f"sqlite:///{(tmp_path / name).as_posix()}")
        init_db(engine)
        with engine.begin() as conn:
            seed(conn, TODAY)
        results.append([rows(engine, t) for t in (organizations, contacts, deals, activities)])
        engine.dispose()
    assert results[0] == results[1]


def test_reset_replaces_changed_data(client):
    engine = client.app.state.engine
    client.post("/api/organizations", json={"name": "Mine"})
    with engine.begin() as conn:
        reset(conn, TODAY)
    names = [o["name"] for o in rows(engine, organizations)]
    assert "Mine" not in names and len(names) == 15


def test_seed_command_replaces_changed_data(tmp_path):
    """DAT-3: the command behind `npm run seed`."""
    url = f"sqlite:///{(tmp_path / 'cmd.db').as_posix()}"
    env = {**os.environ, "DATABASE_URL": url, "VOGO_TODAY": TODAY.isoformat()}
    subprocess.run([sys.executable, "-m", "app.seed"], cwd=BACKEND, env=env, check=True, capture_output=True)
    engine = make_engine(url)
    with engine.begin() as conn:
        conn.execute(organizations.update().values(name="Changed"))
    first = without_ids(rows(engine, organizations), "created_at", "updated_at")
    assert all(o["name"] == "Changed" for o in first)

    result = subprocess.run([sys.executable, "-m", "app.seed"], cwd=BACKEND, env=env, check=True, capture_output=True, text=True)
    assert "Loaded the sample data" in result.stdout
    names = [o["name"] for o in rows(engine, organizations)]
    assert "Changed" not in names and len(names) == 15
    engine.dispose()
