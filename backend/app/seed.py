"""The sample data (SMP-1 to SMP-5). Dates are relative to the day it runs, and a fixed
random seed means the same day always gives the same records.

`python -m app.seed` (behind `npm run seed`) deletes everything and loads it again (DAT-3).
"""

import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert

from . import config
from .db import TABLES_CHILD_FIRST, activities, contacts, deals, has_tables, init_db, make_engine, organizations
from .rules import stage_change_text
from .seed_data import CALLS, CONTACTS, DEALS, EMAILS, FOLLOW_UPS, NOTES, ORGANIZATIONS, TOTAL_ACTIVITIES
from .stages import OPEN_STAGES, USUAL_PROBABILITY


def months_ago(today: date, k: int, day: int) -> date:
    year, month = today.year, today.month - k
    while month <= 0:
        year, month = year - 1, month + 12
    day = min(day, 28)
    if k == 0:
        day = min(day, today.day)
    return date(year, month, day)


def close_date_for(spec, today: date) -> date | None:
    if spec is None:
        return None
    if spec[0] == "days":
        return today + timedelta(days=spec[1])
    return months_ago(today, spec[1], spec[2])


def stamp(day: date, minute: int) -> datetime:
    return datetime.combine(day, time(9, 0)) + timedelta(minutes=minute)


def email_for(name: str, website: str | None) -> str:
    first = name.split()[0].lower()
    if website:
        return f"{first}@{website}"
    return f"{name.lower().replace(' ', '.')}@mailbox.example.com"


def stage_path(stage: str, rng: random.Random) -> list[str]:
    """The stages a deal went through to reach `stage`, starting at New."""
    if stage in OPEN_STAGES:
        return OPEN_STAGES[: OPEN_STAGES.index(stage) + 1]
    middle = OPEN_STAGES[1:]
    if stage == "won":
        steps = sorted(rng.sample(middle, rng.randint(1, 3)), key=OPEN_STAGES.index)
    else:
        steps = middle[: rng.randint(0, 2)]
    return ["new", *steps, stage]


def seed(conn: Connection, today: date) -> dict:
    rng = random.Random(2026)

    # Organisations
    org_ids: dict[str, int] = {}
    org_sites: dict[str, str] = {}
    for i, (name, industry, website, notes) in enumerate(ORGANIZATIONS):
        made = stamp(today - timedelta(days=200 - i * 7), i)
        org_ids[name] = conn.execute(
            insert(organizations).values(
                name=name,
                website=f"https://{website}",
                industry=industry,
                notes=notes,
                created_at=made,
                updated_at=made,
            )
        ).inserted_primary_key[0]
        org_sites[name] = website

    # Contacts
    contact_ids: dict[str, int] = {}
    for i, (name, org, job_title, status) in enumerate(CONTACTS):
        made = stamp(today - timedelta(days=180 - i * 3), i)
        contact_ids[name] = conn.execute(
            insert(contacts).values(
                name=name,
                email=email_for(name, org_sites.get(org)),
                phone=f"07700 900{100 + i * 7:03d}",
                job_title=job_title,
                organization_id=org_ids.get(org),
                status=status,
                created_at=made,
                updated_at=made,
            )
        ).inserted_primary_key[0]

    # Deals, in their column order
    deal_rows = []
    positions: dict[str, int] = {}
    for i, (name, org, contact, stage, pounds, close) in enumerate(DEALS):
        close_date = close_date_for(close, today)
        if stage in OPEN_STAGES:
            created_on = today - timedelta(days=rng.randint(20, 90))
        else:
            created_on = close_date - timedelta(days=rng.randint(30, 80))
        position = positions.get(stage, 0)
        positions[stage] = position + 1
        made = stamp(created_on, i)
        deal_id = conn.execute(
            insert(deals).values(
                name=name,
                organization_id=org_ids.get(org),
                contact_id=contact_ids[contact],
                stage=stage,
                value_pence=pounds * 100,
                probability=USUAL_PROBABILITY[stage],
                close_date=close_date,
                position=position,
                created_at=made,
                updated_at=made,
            )
        ).inserted_primary_key[0]
        deal_rows.append(
            {"id": deal_id, "stage": stage, "contact_id": contact_ids[contact], "created_on": created_on, "close_date": close_date}
        )

    activity_rows: list[dict] = []

    def add(kind, description, occurred_on, contact_id=None, deal_id=None, follow_up_on=None, done=False):
        activity_rows.append(
            {
                "kind": kind,
                "description": description,
                "occurred_on": min(occurred_on, today),
                "contact_id": contact_id,
                "deal_id": deal_id,
                "follow_up_on": follow_up_on,
                "follow_up_done": done,
            }
        )

    # Stage changes, ending at each deal's stage
    for deal in deal_rows:
        path = stage_path(deal["stage"], rng)
        steps = list(zip(path, path[1:]))
        if not steps:
            continue
        end = deal["close_date"] if deal["stage"] not in OPEN_STAGES else today - timedelta(days=rng.choice([0, 1, 2, 4, 6, 9, 14]))
        span = max((end - deal["created_on"]).days, len(steps))
        for n, (old, new) in enumerate(steps, start=1):
            on = deal["created_on"] + timedelta(days=round(span * n / len(steps)))
            add("stage_change", stage_change_text(old, new), on, deal["contact_id"], deal["id"])

    # Follow-ups
    for description, kind, (target, key), due_in, done in FOLLOW_UPS:
        due = today + timedelta(days=due_in)
        occurred = today - timedelta(days=rng.randint(0, 4)) if due_in >= 0 else due - timedelta(days=rng.randint(3, 10))
        if target == "deal":
            deal = deal_rows[key]
            add(kind, description, occurred, deal["contact_id"], deal["id"], due, done)
        else:
            add(kind, description, occurred, contact_ids[key], None, due, done)

    # Notes, calls and emails, a few of them today and yesterday
    texts = {"note": NOTES, "call": CALLS, "email": EMAILS}
    contact_list = list(contact_ids.values())
    recent_days = [0, 0, 1, 1, 2, 3]
    for n in range(TOTAL_ACTIVITIES - len(activity_rows)):
        kind = rng.choice(["note", "call", "call", "email", "email"])
        description = rng.choice(texts[kind])
        days_back = recent_days[n] if n < len(recent_days) else rng.randint(2, 75)
        occurred = today - timedelta(days=days_back)
        if rng.random() < 0.55:
            deal = rng.choice(deal_rows)
            add(kind, description, max(occurred, deal["created_on"]), deal["contact_id"], deal["id"])
        else:
            add(kind, description, occurred, rng.choice(contact_list), None)

    # Created in date order, so timelines read naturally.
    activity_rows.sort(key=lambda a: a["occurred_on"])
    for n, row in enumerate(activity_rows):
        made = stamp(row["occurred_on"], n % 480)
        conn.execute(insert(activities).values(**row, created_at=made, updated_at=made))

    return {
        "organizations": len(org_ids),
        "contacts": len(contact_ids),
        "deals": len(deal_rows),
        "activities": len(activity_rows),
    }


def clear(conn: Connection) -> None:
    """Delete every row, inside the caller's transaction. Never deletes the database file."""
    for table in TABLES_CHILD_FIRST:
        conn.execute(delete(table))


def reset(conn: Connection, today: date) -> dict:
    clear(conn)
    return seed(conn, today)


def main() -> None:
    engine = make_engine(config.database_url())
    if not has_tables(engine):
        init_db(engine)
    with engine.begin() as conn:
        counts = reset(conn, config.today())
    engine.dispose()
    print(
        f"Loaded the sample data: {counts['organizations']} organisations, {counts['contacts']} contacts, "
        f"{counts['deals']} deals and {counts['activities']} activities."
    )


if __name__ == "__main__":
    main()
