from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import Engine, insert, update

from .. import deletes
from ..db import contacts, deals, organizations
from ..deps import get_engine, get_today
from ..errors import FieldError, NotFound
from ..records import get_row, list_contacts, list_deals, now, organization_summaries
from ..schemas import OrganizationCreate, OrganizationUpdate, changes, null_errors

router = APIRouter(prefix="/organizations")


def _read(conn, org_id: int, today: date) -> dict:
    found = organization_summaries(conn, organizations.c.id == org_id)
    if not found:
        raise NotFound()
    org = found[0]
    org["contacts"] = list_contacts(conn, contacts.c.organization_id == org_id)
    org["deals"] = list_deals(conn, today, deals.c.organization_id == org_id)
    return org


@router.get("")
def list_organizations(engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return organization_summaries(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationCreate, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    stamp = now()
    with engine.begin() as conn:
        org_id = conn.execute(
            insert(organizations).values(**body.model_dump(), created_at=stamp, updated_at=stamp)
        ).inserted_primary_key[0]
        return _read(conn, org_id, today)


@router.get("/{org_id}")
def read_organization(org_id: int, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    with engine.begin() as conn:
        return _read(conn, org_id, today)


@router.patch("/{org_id}")
def update_organization(
    org_id: int, body: OrganizationUpdate, engine: Engine = Depends(get_engine), today=Depends(get_today)
):
    data = changes(body)
    if errors := null_errors(data):
        raise FieldError(errors)
    with engine.begin() as conn:
        get_row(conn, organizations, org_id)
        if data:
            conn.execute(update(organizations).where(organizations.c.id == org_id).values(**data, updated_at=now()))
        return _read(conn, org_id, today)


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(org_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_impact_organization(conn, org_id)


@router.delete("/{org_id}")
def delete_organization(org_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_organization(conn, org_id)
