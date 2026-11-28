from datetime import date

from fastapi import APIRouter, Depends

from ..deps import get_today
from ..stages import ACTIVITY_KINDS, CONTACT_STATUSES, STAGES

router = APIRouter()


@router.get("/meta")
def get_meta(today: date = Depends(get_today)):
    return {
        "stages": STAGES,
        "statuses": CONTACT_STATUSES,
        "kinds": ACTIVITY_KINDS,
        "today": today.isoformat(),
    }
