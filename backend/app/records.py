"""Reads shared by the routers, the dashboard and the deletes."""

from datetime import date, datetime

from sqlalchemy import Connection, and_, func, select

from .db import activities, contacts, deals, organizations
from .errors import FieldError, NotFound
from .rules import expected_pence, is_late
from .stages import OPEN_STAGES


def now() -> datetime:
    return datetime.now()


def ref(id_, name):
    return {"id": id_, "name": name} if id_ is not None else None


def get_row(conn: Connection, table, id_: int) -> dict:
    row = conn.execute(select(table).where(table.c.id == id_)).mappings().first()
    if row is None:
        raise NotFound()
    return dict(row)


def check_links(conn: Connection, data: dict) -> None:
    """Refuse IDs of organisations, contacts or deals that don't exist."""
    errors = {}
    for field, table, message in (
        ("organization_id", organizations, "Choose an organisation that exists"),
        ("contact_id", contacts, "Choose a contact that exists"),
        ("deal_id", deals, "Choose a deal that exists"),
    ):
        value = data.get(field)
        if value is not None:
            found = conn.execute(select(table.c.id).where(table.c.id == value)).first()
            if found is None:
                errors[field] = message
    if errors:
        raise FieldError(errors)


# Deals


def _deal_query():
    org = organizations.alias("org")
    con = contacts.alias("con")
    return (
        select(
            deals,
            org.c.name.label("organization_name"),
            con.c.name.label("contact_name"),
        )
        .select_from(deals.outerjoin(org, deals.c.organization_id == org.c.id).outerjoin(con, deals.c.contact_id == con.c.id))
        .order_by(deals.c.stage, deals.c.position, deals.c.id)
    )


def deal_out(row, today: date) -> dict:
    deal = dict(row)
    deal["expected_pence"] = expected_pence(deal["value_pence"], deal["probability"])
    deal["late"] = is_late(deal, today)
    return deal


def list_deals(conn: Connection, today: date, where=None) -> list[dict]:
    query = _deal_query()
    if where is not None:
        query = query.where(where)
    return [deal_out(row, today) for row in conn.execute(query).mappings()]


def get_deal(conn: Connection, deal_id: int, today: date) -> dict:
    found = list_deals(conn, today, deals.c.id == deal_id)
    if not found:
        raise NotFound()
    return found[0]


# Activities


def activity_entries(conn: Connection, where=None, limit: int | None = None) -> list[dict]:
    """Activities newest first (ACT-2), each with its contact, deal and organisation as {id, name}."""
    con = contacts.alias("con")
    deal = deals.alias("deal")
    deal_org = organizations.alias("deal_org")
    con_org = organizations.alias("con_org")
    query = (
        select(
            activities,
            con.c.name.label("contact_name"),
            deal.c.name.label("deal_name"),
            func.coalesce(deal_org.c.id, con_org.c.id).label("organization_id"),
            func.coalesce(deal_org.c.name, con_org.c.name).label("organization_name"),
        )
        .select_from(
            activities.outerjoin(con, activities.c.contact_id == con.c.id)
            .outerjoin(deal, activities.c.deal_id == deal.c.id)
            .outerjoin(deal_org, deal.c.organization_id == deal_org.c.id)
            .outerjoin(con_org, con.c.organization_id == con_org.c.id)
        )
        .order_by(activities.c.occurred_on.desc(), activities.c.created_at.desc(), activities.c.id.desc())
    )
    if where is not None:
        query = query.where(where)
    if limit is not None:
        query = query.limit(limit)
    entries = []
    for row in conn.execute(query).mappings():
        entries.append(
            {
                "id": row["id"],
                "kind": row["kind"],
                "description": row["description"],
                "occurred_on": row["occurred_on"],
                "follow_up_on": row["follow_up_on"],
                "follow_up_done": row["follow_up_done"],
                "created_at": row["created_at"],
                "contact": ref(row["contact_id"], row["contact_name"]),
                "deal": ref(row["deal_id"], row["deal_name"]),
                "organization": ref(row["organization_id"], row["organization_name"]),
            }
        )
    return entries


def get_activity(conn: Connection, activity_id: int) -> dict:
    found = activity_entries(conn, activities.c.id == activity_id)
    if not found:
        raise NotFound()
    return found[0]


# Organisations


def organization_summaries(conn: Connection, where=None) -> list[dict]:
    """ORG-1: each organisation with its contact count, open deal count and open value."""
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("n"))
        .where(contacts.c.organization_id.is_not(None))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("n"),
            func.sum(deals.c.value_pence).label("value"),
        )
        .where(and_(deals.c.organization_id.is_not(None), deals.c.stage.in_(OPEN_STAGES)))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(contact_counts.c.n, 0).label("contact_count"),
            func.coalesce(open_deals.c.n, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.value, 0).label("open_value_pence"),
        )
        .select_from(
            organizations.outerjoin(contact_counts, contact_counts.c.organization_id == organizations.c.id).outerjoin(
                open_deals, open_deals.c.organization_id == organizations.c.id
            )
        )
        .order_by(organizations.c.name, organizations.c.id)
    )
    if where is not None:
        query = query.where(where)
    return [dict(row) for row in conn.execute(query).mappings()]


# Contacts


def list_contacts(conn: Connection, where=None) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id))
        .order_by(contacts.c.name, contacts.c.id)
    )
    if where is not None:
        query = query.where(where)
    return [dict(row) for row in conn.execute(query).mappings()]
