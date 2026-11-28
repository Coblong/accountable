"""Dashboard figures against a small hand-built data set, with today 2026-11-27."""

import pytest


@pytest.fixture
def data(client, make):
    ada = make.contact("Ada")
    deal = lambda name, stage, pounds, close=None, prob=None: make.deal(  # noqa: E731
        name,
        stage=stage,
        value_pence=pounds * 100,
        close_date=close,
        contact_id=ada["id"],
        **({"probability": prob} if prob is not None else {}),
    )
    # Open: 4 deals, 1 late.
    deal("New one", "new", 10_000, "2026-12-20")  # exp 1,000
    deal("Qualified late", "qualified", 20_000, "2026-11-20")  # exp 5,000, late
    deal("Proposal", "proposal", 3_333, "2027-01-10", prob=33)  # exp 1,099.89
    deal("Negotiation", "negotiation", 40_000)  # no close date, exp 30,000
    # Won: this month twice, Sept, Jan 2026 (first chart months), and 13 months ago.
    deal("Won Nov a", "won", 24_000, "2026-11-06")
    deal("Won Nov b", "won", 1_000, "2026-11-27")
    deal("Won Sep", "won", 9_000, "2026-09-14")
    deal("Won Dec 25", "won", 6_000, "2025-12-01")
    deal("Won Jan", "won", 3_000, "2026-01-31")
    deal("Won 13 months ago", "won", 99_000, "2025-10-31")
    # Lost: one in window, one out.
    deal("Lost Aug", "lost", 5_000, "2026-08-12")
    deal("Lost old", "lost", 7_000, "2025-11-30")
    # Follow-ups
    make.activity("Overdue a", contact_id=ada["id"], follow_up_on="2026-11-20", occurred_on="2026-11-10")
    make.activity("Overdue b", contact_id=ada["id"], follow_up_on="2026-11-26", occurred_on="2026-11-11")
    make.activity("Today", contact_id=ada["id"], follow_up_on="2026-11-27", occurred_on="2026-11-12")
    make.activity("In 7 days", contact_id=ada["id"], follow_up_on="2026-12-04", occurred_on="2026-11-13")
    make.activity("In 8 days", contact_id=ada["id"], follow_up_on="2026-12-05", occurred_on="2026-11-14")
    make.activity("Done", contact_id=ada["id"], follow_up_on="2026-11-21", follow_up_done=True, occurred_on="2026-11-15")
    return client.get("/api/dashboard").json()


def test_today(data):
    assert data["today"] == "2026-11-27"


def test_open_value_and_counts(data):
    """DSH-2"""
    head = data["headline"]
    assert head["open_value_pence"] == (10_000 + 20_000 + 3_333 + 40_000) * 100
    assert head["open_count"] == 4
    assert head["late_count"] == 1


def test_expected_revenue(data):
    """DSH-2, STG-8: each deal rounded to whole pence, then added up."""
    assert data["headline"]["expected_pence"] == 100_000 + 500_000 + 109_989 + 3_000_000


def test_won_this_month_and_last_12_months(data):
    head = data["headline"]
    assert head["won_this_month_pence"] == 25_000 * 100
    assert head["won_12m_pence"] == (24_000 + 1_000 + 9_000 + 6_000 + 3_000) * 100


def test_twelve_months_ending_this_month(data):
    """DSH-3"""
    months = data["revenue_by_month"]
    assert [m["month"] for m in months] == [
        "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05",
        "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11",
    ]  # fmt: skip
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-11"]["revenue_pence"] == 2_500_000
    assert by_month["2026-11"]["deals_won"] == 2
    assert by_month["2025-12"]["revenue_pence"] == 600_000
    assert by_month["2026-02"]["revenue_pence"] == 0


def test_three_month_average_with_fewer_months_at_the_start(data):
    """DSH-3"""
    avg = [m["average_pence"] for m in data["revenue_by_month"]]
    assert avg[0] == 600_000  # Dec alone
    assert avg[1] == 450_000  # (6,000 + 3,000) / 2
    assert avg[2] == 300_000  # (6,000 + 3,000 + 0) / 3
    assert avg[3] == 100_000  # (3,000 + 0 + 0) / 3
    assert avg[11] == 1_133_333  # (Sep 9,000 + Oct 0 + Nov 25,000) / 3, to whole pence


def test_win_rate(data):
    """DSH-4: Won / (Won + Lost), closed in the last 12 months. 5 won, 1 lost."""
    assert data["headline"]["win_rate"] == 83


def test_win_rate_none_when_nothing_closed(client, make):
    make.deal("Open", stage="new")
    assert client.get("/api/dashboard").json()["headline"]["win_rate"] is None


def test_stage_blocks(data):
    """DSH-5"""
    stages = {s["stage"]: s for s in data["stages"]}
    assert [s["stage"] for s in data["stages"]] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert stages["qualified"]["count"] == 1
    assert stages["qualified"]["value_pence"] == 2_000_000
    assert stages["qualified"]["expected_pence"] == 500_000
    open_value = data["headline"]["open_value_pence"]
    assert stages["negotiation"]["share"] == pytest.approx(4_000_000 / open_value)
    assert stages["won"]["share"] is None and stages["lost"]["share"] is None
    # Won and Lost blocks show what's there now, closed in the last 12 months.
    assert stages["won"]["count"] == 5
    assert stages["lost"]["count"] == 1


def test_follow_ups(data):
    """DSH-7"""
    overdue = [a["description"] for a in data["follow_ups"]["overdue"]]
    upcoming = [a["description"] for a in data["follow_ups"]["upcoming"]]
    assert overdue == ["Overdue a", "Overdue b"]
    assert upcoming == ["Today", "In 7 days"]
    assert data["follow_ups"]["overdue"][0]["contact"]["name"] == "Ada"


def test_recent_activity(client, make):
    """DSH-6"""
    contact = make.contact()
    deal = make.deal(contact_id=contact["id"])
    for i in range(55):
        make.activity(f"Note {i}", kind="note", contact_id=contact["id"], occurred_on="2026-11-01")
    make.activity("Newest", deal_id=deal["id"])
    recent = client.get("/api/dashboard").json()["recent_activity"]
    assert len(recent) == 50
    assert recent[0]["description"] == "Newest"
    assert recent[0]["deal"]["id"] == deal["id"]
    assert recent[0]["contact"]["id"] == contact["id"]
    assert recent[1]["description"] == "Note 54"


def test_deal_closed_13_months_ago_is_left_out(data):
    assert all(m["revenue_pence"] < 9_900_000 for m in data["revenue_by_month"])
    assert data["headline"]["won_12m_pence"] < 9_900_000
    stages = {s["stage"]: s for s in data["stages"]}
    assert stages["won"]["value_pence"] == (24_000 + 1_000 + 9_000 + 6_000 + 3_000) * 100
