from conftest import TODAY


def column(client, stage):
    return [(d["name"], d["position"]) for d in client.get("/api/deals").json() if d["stage"] == stage]


def build_column(make, stage, names):
    # New deals go to the top, so add them in reverse.
    return {name: make.deal(name, stage=stage) for name in reversed(names)}


def move(client, deal, stage, index):
    return client.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": index})


def test_move_within_column(client, make):
    deals = build_column(make, "new", ["A", "B", "C", "D"])
    assert column(client, "new") == [("A", 0), ("B", 1), ("C", 2), ("D", 3)]
    assert move(client, deals["A"], "new", 2).status_code == 200
    assert column(client, "new") == [("B", 0), ("C", 1), ("A", 2), ("D", 3)]
    move(client, deals["D"], "new", 0)
    assert column(client, "new") == [("D", 0), ("B", 1), ("C", 2), ("A", 3)]


def test_move_to_another_column_renumbers_both(client, make):
    new = build_column(make, "new", ["A", "B", "C"])
    build_column(make, "qualified", ["X", "Y"])
    move(client, new["B"], "qualified", 1)
    assert column(client, "new") == [("A", 0), ("C", 1)]
    assert column(client, "qualified") == [("X", 0), ("B", 1), ("Y", 2)]


def test_move_to_another_column_applies_stage_rules(client, make):
    """STG-2, STG-4, STG-6"""
    contact = make.contact()
    deal = make.deal("Deal", stage="negotiation", contact_id=contact["id"], close_date="2026-12-20")
    moved = move(client, deal, "won", 0).json()
    assert moved["stage"] == "won"
    assert moved["probability"] == 100
    assert moved["close_date"] == TODAY.isoformat()
    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert [a["description"] for a in timeline] == ["Moved from Negotiation to Won"]
    assert timeline[0]["contact"]["id"] == contact["id"]


def test_move_within_same_column_writes_no_stage_change(client, make):
    deals = build_column(make, "proposal", ["A", "B"])
    move(client, deals["A"], "proposal", 1)
    assert client.get(f"/api/deals/{deals['A']['id']}").json()["timeline"] == []


def test_index_past_the_end_puts_card_last(client, make):
    deals = build_column(make, "new", ["A", "B", "C"])
    move(client, deals["A"], "new", 99)
    assert column(client, "new") == [("B", 0), ("C", 1), ("A", 2)]


def test_unknown_stage_or_deal_is_refused(client, make):
    deal = make.deal()
    assert move(client, deal, "nowhere", 0).status_code == 422
    assert client.post("/api/deals/999/move", json={"stage": "new", "index": 0}).status_code == 404
