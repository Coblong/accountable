from datetime import date, timedelta

from app.rules import (
    apply_deal_changes,
    expected_pence,
    follow_up_state,
    group_follow_ups,
    is_late,
    stage_change_text,
)
from app.stages import USUAL_PROBABILITY

TODAY = date(2026, 11, 27)


def deal(**kw):
    base = {"stage": "proposal", "probability": 50, "close_date": date(2026, 12, 10)}
    base.update(kw)
    return base


def test_usual_probabilities_match_the_spec():
    """STG-1"""
    assert USUAL_PROBABILITY == {
        "new": 10,
        "qualified": 25,
        "proposal": 50,
        "negotiation": 75,
        "won": 100,
        "lost": 0,
    }


def test_stage_change_sets_usual_probability():
    """STG-2"""
    values, change = apply_deal_changes(deal(), {"stage": "negotiation"}, TODAY)
    assert values["probability"] == 75
    assert change == ("proposal", "negotiation")


def test_stage_change_with_hand_set_probability_keeps_hand_set():
    """STG-2"""
    values, _ = apply_deal_changes(deal(), {"stage": "negotiation", "probability": 60}, TODAY)
    assert values["probability"] == 60


def test_stage_change_with_unchanged_probability_in_request_uses_usual():
    """STG-2: a form that sends the old probability back hasn't set it by hand."""
    values, _ = apply_deal_changes(deal(), {"stage": "negotiation", "probability": 50}, TODAY)
    assert values["probability"] == 75


def test_probability_only_edit_keeps_hand_set_value():
    """STG-3"""
    values, change = apply_deal_changes(deal(), {"probability": 35}, TODAY)
    assert values["probability"] == 35
    assert change is None
    assert "stage" not in values


def test_same_stage_is_not_a_change():
    values, change = apply_deal_changes(deal(probability=35), {"stage": "proposal"}, TODAY)
    assert change is None
    assert values.get("probability", 35) == 35


def test_moving_to_won_or_lost_sets_close_date_to_today():
    """STG-4"""
    for target in ("won", "lost"):
        values, _ = apply_deal_changes(deal(), {"stage": target}, TODAY)
        assert values["close_date"] == TODAY
        assert values["probability"] == USUAL_PROBABILITY[target]


def test_moving_between_won_and_lost_sets_today_again():
    """STG-4"""
    old = date(2026, 6, 1)
    values, _ = apply_deal_changes(deal(stage="won", probability=100, close_date=old), {"stage": "lost"}, TODAY)
    assert values["close_date"] == TODAY
    values, _ = apply_deal_changes(deal(stage="lost", probability=0, close_date=old), {"stage": "won"}, TODAY)
    assert values["close_date"] == TODAY


def test_moving_to_won_with_hand_set_close_date_keeps_it():
    picked = date(2026, 11, 20)
    values, _ = apply_deal_changes(deal(), {"stage": "won", "close_date": picked}, TODAY)
    assert values["close_date"] == picked


def test_moving_back_to_open_stage_keeps_close_date():
    """STG-5"""
    old = date(2026, 6, 1)
    values, _ = apply_deal_changes(deal(stage="won", probability=100, close_date=old), {"stage": "proposal"}, TODAY)
    assert values.get("close_date", old) == old
    assert values["probability"] == 50


def test_late_rules():
    """STG-7"""
    yesterday = TODAY - timedelta(days=1)
    assert is_late(deal(close_date=yesterday), TODAY)
    assert not is_late(deal(close_date=TODAY), TODAY)
    assert not is_late(deal(close_date=None), TODAY)
    assert not is_late(deal(stage="won", close_date=yesterday), TODAY)
    assert not is_late(deal(stage="lost", close_date=yesterday), TODAY)


def test_expected_revenue_rounds_to_whole_pence():
    """STG-8"""
    assert expected_pence(1_000_000, 50) == 500_000
    assert expected_pence(333, 25) == 83  # 83.25
    assert expected_pence(2, 25) == 1  # 0.5 rounds half up
    assert expected_pence(1, 0) == 0


def test_stage_change_text():
    assert stage_change_text("proposal", "negotiation") == "Moved from Proposal to Negotiation"


def act(follow_up_on, done=False):
    return {"follow_up_on": follow_up_on, "follow_up_done": done}


def test_follow_up_grouping():
    """ACT-4"""
    assert follow_up_state(act(TODAY - timedelta(days=1)), TODAY) == "overdue"
    assert follow_up_state(act(TODAY), TODAY) == "upcoming"
    assert follow_up_state(act(TODAY + timedelta(days=7)), TODAY) == "upcoming"
    assert follow_up_state(act(TODAY + timedelta(days=8)), TODAY) == "later"
    assert follow_up_state(act(TODAY - timedelta(days=3), done=True), TODAY) is None
    assert follow_up_state(act(None), TODAY) is None

    items = [
        act(TODAY + timedelta(days=2)),
        act(TODAY - timedelta(days=1)),
        act(TODAY - timedelta(days=5)),
        act(TODAY + timedelta(days=30)),
        act(TODAY, done=True),
        act(TODAY),
    ]
    groups = group_follow_ups(items, TODAY)
    assert [a["follow_up_on"] for a in groups["overdue"]] == [TODAY - timedelta(days=5), TODAY - timedelta(days=1)]
    assert [a["follow_up_on"] for a in groups["upcoming"]] == [TODAY, TODAY + timedelta(days=2)]
