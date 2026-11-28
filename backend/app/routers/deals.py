from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import Connection, Engine, insert, update

from .. import deletes, positions
from ..db import activities, deals
from ..deps import get_engine, get_today
from ..errors import FieldError
from ..records import activity_entries, check_links, get_deal, get_row, list_deals, now, ref
from ..rules import apply_deal_changes, stage_change_text
from ..schemas import DealCreate, DealMove, DealUpdate, changes, null_errors
from ..stages import CLOSED_STAGES, USUAL_PROBABILITY

router = APIRouter(prefix="/deals")


def _read(conn: Connection, deal_id: int, today: date) -> dict:
    deal = get_deal(conn, deal_id, today)
    deal["organization"] = ref(deal["organization_id"], deal["organization_name"])
    deal["contact"] = ref(deal["contact_id"], deal["contact_name"])
    deal["timeline"] = activity_entries(conn, activities.c.deal_id == deal_id)
    return deal


def write_stage_change(conn: Connection, deal_id: int, old: str, new: str, today: date) -> None:
    """STG-6: a stage_change entry on the deal and its main contact, if it has one."""
    contact_id = get_row(conn, deals, deal_id)["contact_id"]
    stamp = now()
    conn.execute(
        insert(activities).values(
            kind="stage_change",
            deal_id=deal_id,
            contact_id=contact_id,
            description=stage_change_text(old, new),
            occurred_on=today,
            follow_up_done=False,
            created_at=stamp,
            updated_at=stamp,
        )
    )


@router.get("")
def list_all(engine: Engine = Depends(get_engine), today=Depends(get_today)):
    with engine.begin() as conn:
        return list_deals(conn, today)


@router.post("", status_code=201)
def create_deal(body: DealCreate, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    data = body.model_dump()
    if data["probability"] is None:
        data["probability"] = USUAL_PROBABILITY[data["stage"]]
    if data["stage"] in CLOSED_STAGES and data["close_date"] is None:
        data["close_date"] = today
    stamp = now()
    with engine.begin() as conn:
        check_links(conn, data)
        position = positions.insert_at_top(conn, data["stage"])
        deal_id = conn.execute(
            insert(deals).values(**data, position=position, created_at=stamp, updated_at=stamp)
        ).inserted_primary_key[0]
        return _read(conn, deal_id, today)


@router.get("/{deal_id}")
def read_deal(deal_id: int, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    with engine.begin() as conn:
        return _read(conn, deal_id, today)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, body: DealUpdate, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    data = changes(body)
    if errors := null_errors(data):
        raise FieldError(errors)
    with engine.begin() as conn:
        current = get_row(conn, deals, deal_id)
        check_links(conn, data)
        values, stage_change = apply_deal_changes(current, data, today)
        if stage_change:
            # A deal moved by editing goes to the top of its new column, like a new deal.
            values["position"] = positions.insert_at_top(conn, stage_change[1])
        if values:
            conn.execute(update(deals).where(deals.c.id == deal_id).values(**values, updated_at=now()))
        if stage_change:
            positions.renumber_column(conn, stage_change[0])
            write_stage_change(conn, deal_id, *stage_change, today)
        return _read(conn, deal_id, today)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: DealMove, engine: Engine = Depends(get_engine), today=Depends(get_today)):
    """PIP-3: put the card at `index` in the target column (counted without the card)."""
    with engine.begin() as conn:
        current = get_row(conn, deals, deal_id)
        values, stage_change = apply_deal_changes(current, {"stage": body.stage}, today)
        if stage_change:
            conn.execute(update(deals).where(deals.c.id == deal_id).values(**values, updated_at=now()))
        positions.move_deal(conn, deal_id, current["stage"], body.stage, body.index)
        if stage_change:
            write_stage_change(conn, deal_id, *stage_change, today)
        return get_deal(conn, deal_id, today)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_impact_deal(conn, deal_id)


@router.delete("/{deal_id}")
def delete_deal(deal_id: int, engine: Engine = Depends(get_engine)):
    with engine.begin() as conn:
        return deletes.delete_deal(conn, deal_id)
