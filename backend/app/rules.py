"""Business rules as pure functions, with no database."""

from datetime import date, timedelta

from .stages import CLOSED_STAGES, OPEN_STAGES, STAGE_LABELS, USUAL_PROBABILITY


def _hand_set(field: str, current: dict, changes: dict) -> bool:
    """A field counts as set by hand when the request includes it with a new value.
    A form that sends back the value it was given hasn't changed it."""
    return field in changes and changes[field] != current.get(field)


def apply_deal_changes(current: dict, changes: dict, today: date) -> tuple[dict, tuple[str, str] | None]:
    """Apply STG-2 to STG-5 to an edit.

    `current` holds the deal's stage, probability and close_date. `changes` holds only
    the fields the request included. Returns the values to write and (old, new) when
    the stage changed.
    """
    values = dict(changes)
    new_stage = changes.get("stage", current["stage"])
    if new_stage == current["stage"]:
        return values, None

    old_stage = current["stage"]
    if not _hand_set("probability", current, changes):
        values["probability"] = USUAL_PROBABILITY[new_stage]
    if new_stage in CLOSED_STAGES and not _hand_set("close_date", current, changes):
        values["close_date"] = today
    return values, (old_stage, new_stage)


def is_late(deal: dict, today: date) -> bool:
    """STG-7"""
    return deal["stage"] in OPEN_STAGES and deal.get("close_date") is not None and deal["close_date"] < today


def expected_pence(value_pence: int, probability: int) -> int:
    """STG-8: value times probability, rounded half up to whole pence."""
    return (value_pence * probability + 50) // 100


def stage_change_text(old: str, new: str) -> str:
    return f"Moved from {STAGE_LABELS[old]} to {STAGE_LABELS[new]}"


def follow_up_state(activity: dict, today: date) -> str | None:
    """ACT-4: 'overdue', 'upcoming', 'later', or None when there's no open follow-up."""
    due = activity.get("follow_up_on")
    if due is None or activity.get("follow_up_done"):
        return None
    if due < today:
        return "overdue"
    if due <= today + timedelta(days=7):
        return "upcoming"
    return "later"


def group_follow_ups(activities: list[dict], today: date) -> dict[str, list[dict]]:
    """Overdue and upcoming follow-ups, each soonest first. Later and done ones are left out."""
    groups: dict[str, list[dict]] = {"overdue": [], "upcoming": []}
    for activity in activities:
        state = follow_up_state(activity, today)
        if state in groups:
            groups[state].append(activity)
    for items in groups.values():
        items.sort(key=lambda a: (a["follow_up_on"], a.get("id") or 0))
    return groups
