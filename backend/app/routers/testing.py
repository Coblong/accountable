"""Only mounted when VOGO_TEST_MODE=1, which only the Playwright config sets."""

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import Engine

from ..deps import get_engine, get_today
from ..seed import reset

router = APIRouter(prefix="/test")


@router.post("/reset")
def reset_data(engine: Engine = Depends(get_engine), today: date = Depends(get_today)):
    with engine.begin() as conn:
        counts = reset(conn, today)
    return counts
