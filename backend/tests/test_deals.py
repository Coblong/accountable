from conftest import TODAY


def stage_changes(client, deal_id):
    timeline = client.get(f"/api/deals/{deal_id}").json()["timeline"]
    return [a for a in timeline if a["kind"] == "stage_change"]


def test_create_read_update_list(client, make):
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    deal = make.deal("MVP build", stage="proposal", value_pence=3_500_000, organization_id=org["id"], contact_id=contact["id"], close_date="2026-12-10")
    assert deal["probability"] == 50
    assert deal["expected_pence"] == 1_750_000
    assert deal["organization"]["name"] == "Lumen Labs"
    assert deal["contact"]["name"] == "Priya Nair"

    updated = client.patch(f"/api/deals/{deal['id']}", json={"value_pence": 4_000_000}).json()
    assert updated["value_pence"] == 4_000_000

    rows = client.get("/api/deals").json()
    assert rows[0]["organization_name"] == "Lumen Labs"  # DEA-1
    assert rows[0]["contact_name"] == "Priya Nair"


def test_missing_id_gives_404(client):
    assert client.get("/api/deals/999").status_code == 404
    assert client.post("/api/deals/999/move", json={"stage": "won", "index": 0}).status_code == 404


def test_deal_saves_with_no_organisation(client, make):
    deal = make.deal()
    assert deal["organization"] is None and deal["contact"] is None


def test_new_deal_goes_to_top_of_its_column(client, make):
    """PIP-5"""
    first = make.deal("First", stage="qualified")
    second = make.deal("Second", stage="qualified")
    column = [d for d in client.get("/api/deals").json() if d["stage"] == "qualified"]
    assert [(d["id"], d["position"]) for d in column] == [(second["id"], 0), (first["id"], 1)]


def test_late_flag_on_list(client, make):
    make.deal("Late", stage="proposal", close_date="2026-11-20")
    make.deal("Due today", stage="proposal", close_date=TODAY.isoformat())
    rows = {d["name"]: d for d in client.get("/api/deals").json()}
    assert rows["Late"]["late"] is True
    assert rows["Due today"]["late"] is False


def test_edit_that_changes_stage_writes_one_stage_change(client, make):
    """STG-6"""
    contact = make.contact()
    deal = make.deal(stage="proposal", contact_id=contact["id"])
    assert stage_changes(client, deal["id"]) == []  # creating writes none

    updated = client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation"}).json()
    assert updated["probability"] == 75
    changes = stage_changes(client, deal["id"])
    assert len(changes) == 1
    assert changes[0]["description"] == "Moved from Proposal to Negotiation"
    assert changes[0]["contact"] == {"id": contact["id"], "name": "Priya Nair"}
    assert changes[0]["occurred_on"] == TODAY.isoformat()

    contact_timeline = client.get(f"/api/contacts/{contact['id']}").json()["timeline"]
    assert [a["description"] for a in contact_timeline] == ["Moved from Proposal to Negotiation"]

    client.patch(f"/api/deals/{deal['id']}", json={"name": "Renamed"})
    assert len(stage_changes(client, deal["id"])) == 1


def test_edit_with_stage_and_hand_set_probability(client, make):
    """STG-2, STG-3"""
    deal = make.deal(stage="proposal")
    updated = client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation", "probability": 60}).json()
    assert updated["probability"] == 60
    updated = client.patch(f"/api/deals/{deal['id']}", json={"probability": 65}).json()
    assert updated["probability"] == 65
    assert updated["stage"] == "negotiation"


def test_edit_to_won_sets_close_date_and_moves_to_top(client, make):
    """STG-4"""
    make.deal("Already won", stage="won", close_date="2026-10-01")
    deal = make.deal(stage="negotiation", close_date="2026-12-20")
    updated = client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"}).json()
    assert updated["close_date"] == TODAY.isoformat()
    assert updated["probability"] == 100
    assert updated["position"] == 0


def test_created_as_won_gets_today_if_no_close_date(client, make):
    assert make.deal(stage="won")["close_date"] == TODAY.isoformat()
