"""What each delete removes or unlinks (DEL-1 to DEL-3).

The impact counts and the deletes use the same conditions, so the confirm dialog
can't promise something different from what happens. Every delete runs on the
caller's connection, inside one transaction (DEL-5).
"""

from sqlalchemy import Connection, and_, delete, func, select, update

from .db import activities, contacts, deals, organizations
from .positions import renumber_column
from .records import get_row


def _count(conn: Connection, table, where) -> int:
    return conn.execute(select(func.count()).select_from(table).where(where)).scalar_one()


# Organisations


def delete_impact_organization(conn: Connection, org_id: int) -> dict:
    org = get_row(conn, organizations, org_id)
    return {
        "name": org["name"],
        "contacts": _count(conn, contacts, contacts.c.organization_id == org_id),
        "deals": _count(conn, deals, deals.c.organization_id == org_id),
    }


def delete_organization(conn: Connection, org_id: int) -> dict:
    impact = delete_impact_organization(conn, org_id)
    conn.execute(update(contacts).where(contacts.c.organization_id == org_id).values(organization_id=None))
    conn.execute(update(deals).where(deals.c.organization_id == org_id).values(organization_id=None))
    _delete_row(conn, organizations, org_id)
    return impact


# Contacts


def _contact_only_activities(contact_id: int):
    return and_(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None))


def delete_impact_contact(conn: Connection, contact_id: int) -> dict:
    contact = get_row(conn, contacts, contact_id)
    return {
        "name": contact["name"],
        "activities": _count(conn, activities, _contact_only_activities(contact_id)),
        "deal_activities_kept": _count(
            conn, activities, and_(activities.c.contact_id == contact_id, activities.c.deal_id.is_not(None))
        ),
        "deals": _count(conn, deals, deals.c.contact_id == contact_id),
    }


def delete_contact(conn: Connection, contact_id: int) -> dict:
    impact = delete_impact_contact(conn, contact_id)
    conn.execute(delete(activities).where(_contact_only_activities(contact_id)))
    conn.execute(update(activities).where(activities.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
    _delete_row(conn, contacts, contact_id)
    return impact


# Deals


def delete_impact_deal(conn: Connection, deal_id: int) -> dict:
    deal = get_row(conn, deals, deal_id)
    return {
        "name": deal["name"],
        "activities": _count(conn, activities, activities.c.deal_id == deal_id),
    }


def delete_deal(conn: Connection, deal_id: int) -> dict:
    impact = delete_impact_deal(conn, deal_id)
    stage = get_row(conn, deals, deal_id)["stage"]
    conn.execute(delete(activities).where(activities.c.deal_id == deal_id))
    _delete_row(conn, deals, deal_id)
    renumber_column(conn, stage)
    return impact


# Activities


def delete_activity(conn: Connection, activity_id: int) -> None:
    _delete_row(conn, activities, activity_id)


def _delete_row(conn: Connection, table, id_: int) -> None:
    conn.execute(delete(table).where(table.c.id == id_))
