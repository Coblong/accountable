from datetime import date

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import Engine, insert, update

from .. import deletes
from ..db import activities, deals
from ..deps import get_engine, get_today
from ..errors import FieldError
from ..records import check_links, get_activity, get_row, now
from ..schemas import ActivityCreate, ActivityUpdate, changes, null_errors

router = APIRouter(prefix="/activities")

STAGE_CHANGE_LOCKED = JSONResponse({"detail": "Stage changes are written by the app and can't be changed by hand"}, status_code=409)


@router.post("", status_code=201)
def create_activity(body: ActivityCreate, engine: Engine = Depends(get_engine), today: date = Depends(get_today)):
    data = body.model_dump()
    if data["contact_id"] is None and data["deal_id"] is None:
        raise FieldError({"contact_id": "Log it on a contact or a deal"})
    if data["occurred_on"] is None:
        data["occurred_on"] = today
    stamp = now()
    with engine.begin() as conn:
        check_links(conn, data)
        if data["deal_id"] is not None:
            # ACT-1: an activity on a deal also belongs to its main contact, fixed now (concern 5),
            # and to no other contact.
            main_contact = get_row(conn, deals, data["deal_id"])["contact_id"]
            if data["contact_id"] is not None and data["contact_id"] != main_contact:
                raise FieldError({"contact_id": "An activity on a deal goes to the deal's main contact"})
            data["contact_id"] = main_contact
        activity_id = conn.execute(
            insert(activities).values(**data, created_at=stamp, updated_at=stamp)
        ).inserted_primary_key[0]
        return get_activity(conn, activity_id)


@router.patch("/{activity_id}")
def update_activity(activity_id: int, body: ActivityUpdate, engine: Engine = Depends(get_engine)):
    data = changes(body)
    if errors := null_errors(data):
        raise FieldError(errors)
    with engine.begin() as conn:
        current = get_row(conn, activities, activity_id)
        if current["kind"] == "stage_change":
            return STAGE_CHANGE_LOCKED
        if data:
            conn.execute(update(activities).where(activities.c.id == activity_id).values(**data, updated_at=now()))
        return get_activity(conn, activity_id)


@router.delete("/{activity_id}")
def delete_activity(activity_id: int, engine: Engine = Depends(get_engine)):
    """DEL-4: only this activity. Stage changes go only with their deal."""
    with engine.begin() as conn:
        current = get_row(conn, activities, activity_id)
        if current["kind"] == "stage_change":
            return STAGE_CHANGE_LOCKED
        deletes.delete_activity(conn, activity_id)
        return {"deleted": activity_id}
