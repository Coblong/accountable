from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import Engine, insert, update

from .. import deletes
from ..db import activities, contacts, deals
from ..deps import get_engine, get_today
from ..errors import FieldError, NotFound
from ..records import activity_entries, check_links, get_row, list_contacts, list_deals, now, ref
from ..schemas import ContactCreate, ContactUpdate, Status, changes, null_errors

router = APIRouter(prefix="/contacts")


def _read(conn, contact_id: int, today: date) -> dict:
    found = list_contacts(conn, contacts.c.id == contact_id)
    if not found:
        raise NotFound()
    contact = found[0]
    contact["organization"] = ref(contact["organization_id"], contact["organization_name"])
    contact["deals"] = list_deals(conn, today, deals.c.contact_id == contact_id)
    contact["timeline"] = activity_entries(conn, activities.c.contact_id == contact_id)
    return contact


@router.get("")
def list_all(status: Status | None = None, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return list_contacts(conn, contacts.c.status == status if status else None)


@router.post("", status_code=201)
def create_contact(body: ContactCreate, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    stamp = now()
    with engine.begin() as conn:
        check_links(conn, body.model_dump())
        contact_id = conn.execute(
            insert(contacts).values(**body.model_dump(), created_at=stamp, updated_at=stamp)
        ).inserted_primary_key[0]
        return _read(conn, contact_id, today)


@router.get("/{contact_id}")
def read_contact(contact_id: int, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    with engine.begin() as conn:
        return _read(conn, contact_id, today)


@router.patch("/{contact_id}")
def update_contact(contact_id: int, body: ContactUpdate, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    data = changes(body)
    if errors := null_errors(data):
        raise FieldError(errors)
    with engine.begin() as conn:
        get_row(conn, contacts, contact_id)
        check_links(conn, data)
        if data:
            conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**data, updated_at=now()))
        return _read(conn, contact_id, today)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_impact_contact(conn, contact_id)


@router.delete("/{contact_id}")
def delete_contact(contact_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_contact(conn, contact_id)
