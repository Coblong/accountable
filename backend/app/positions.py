"""Card positions in pipeline columns. Positions in a column are always 0 to n-1, with no gaps."""

from sqlalchemy import Connection, select, update

from .db import deals


def _column_ids(conn: Connection, stage: str, without: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    ids = [row.id for row in conn.execute(query)]
    return [i for i in ids if i != without]


def _renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def renumber_column(conn: Connection, stage: str) -> None:
    _renumber(conn, _column_ids(conn, stage))


def insert_at_top(conn: Connection, stage: str) -> int:
    """Make room at the top of a column for a new card. Returns its position, 0."""
    _renumber_from(conn, _column_ids(conn, stage), start=1)
    return 0


def _renumber_from(conn: Connection, ids: list[int], start: int) -> None:
    for offset, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=start + offset))


def move_deal(conn: Connection, deal_id: int, from_stage: str, to_stage: str, index: int) -> None:
    """Take the card out of its column and put it at `index` in the target column.

    `index` counts places in the target column without the moved card. An index past
    the end puts the card last. The deal's stage must already be written as to_stage.
    """
    if from_stage != to_stage:
        _renumber(conn, _column_ids(conn, from_stage, without=deal_id))
    target = _column_ids(conn, to_stage, without=deal_id)
    index = max(0, min(index, len(target)))
    target.insert(index, deal_id)
    _renumber(conn, target)
