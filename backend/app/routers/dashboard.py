from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import Engine

from ..dashboard import build_dashboard
from ..deps import get_engine, get_today

router = APIRouter()


@router.get("/dashboard")
def get_dashboard(engine: Engine = Depends(get_engine), today: date = Depends(get_today)):
    with engine.begin() as conn:
        return build_dashboard(conn, today)
