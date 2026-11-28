"""Every dashboard figure (DSH-2 to DSH-7), worked out in Python from the current data."""

from datetime import date, timedelta

from sqlalchemy import Connection, and_, or_

from .db import activities
from .records import activity_entries, list_deals
from .rules import group_follow_ups
from .stages import OPEN_STAGES, STAGE_KEYS

RECENT_LIMIT = 50


def _month_key(d: date) -> str:
    return f"{d.year:04d}-{d.month:02d}"


def last_12_months(today: date) -> list[str]:
    """The 12 months ending with this month, oldest first."""
    year, month = today.year, today.month
    keys = []
    for _ in range(12):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return list(reversed(keys))


def _round_div(total: int, count: int) -> int:
    """Divide and round half up to whole pence."""
    return (2 * total + count) // (2 * count)


def build_dashboard(conn: Connection, today: date) -> dict:
    deals = list_deals(conn, today)
    months = last_12_months(today)
    in_window = set(months)

    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    open_value = sum(d["value_pence"] for d in open_deals)

    closed = [d for d in deals if d["stage"] not in OPEN_STAGES and d["close_date"] and _month_key(d["close_date"]) in in_window]
    won = [d for d in closed if d["stage"] == "won"]
    lost = [d for d in closed if d["stage"] == "lost"]

    revenue = dict.fromkeys(months, 0)
    deals_won = dict.fromkeys(months, 0)
    for d in won:
        key = _month_key(d["close_date"])
        revenue[key] += d["value_pence"]
        deals_won[key] += 1

    revenue_by_month = []
    for i, key in enumerate(months):
        window = months[max(0, i - 2) : i + 1]
        revenue_by_month.append(
            {
                "month": key,
                "revenue_pence": revenue[key],
                "deals_won": deals_won[key],
                "average_pence": _round_div(sum(revenue[k] for k in window), len(window)),
            }
        )

    win_rate = round(100 * len(won) / len(closed)) if closed else None

    stages = []
    for stage in STAGE_KEYS:
        at_stage = [d for d in (open_deals if stage in OPEN_STAGES else closed) if d["stage"] == stage]
        value = sum(d["value_pence"] for d in at_stage)
        stages.append(
            {
                "stage": stage,
                "count": len(at_stage),
                "value_pence": value,
                "expected_pence": sum(d["expected_pence"] for d in at_stage),
                "share": (value / open_value if open_value else 0) if stage in OPEN_STAGES else None,
            }
        )

    upcoming_end = today + timedelta(days=7)
    open_follow_ups = activity_entries(
        conn,
        and_(
            activities.c.follow_up_on.is_not(None),
            activities.c.follow_up_on <= upcoming_end,
            or_(activities.c.follow_up_done.is_(False), activities.c.follow_up_done.is_(None)),
        ),
    )

    return {
        "today": today,
        "headline": {
            "open_value_pence": open_value,
            "open_count": len(open_deals),
            "late_count": sum(1 for d in open_deals if d["late"]),
            "expected_pence": sum(d["expected_pence"] for d in open_deals),
            "won_this_month_pence": revenue[months[-1]],
            "won_12m_pence": sum(revenue.values()),
            "win_rate": win_rate,
        },
        "revenue_by_month": revenue_by_month,
        "stages": stages,
        "follow_ups": group_follow_ups(open_follow_ups, today),
        "recent_activity": activity_entries(conn, limit=RECENT_LIMIT),
    }
