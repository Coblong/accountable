from conftest import TODAY


def timeline(client, kind, id_):
    return client.get(f"/api/{kind}/{id_}").json()["timeline"]


def test_activity_on_deal_takes_main_contact(client, make):
    """ACT-1"""
    contact = make.contact()
    deal = make.deal(contact_id=contact["id"])
    activity = make.activity("Sent the proposal", kind="email", deal_id=deal["id"])
    assert activity["contact"] == {"id": contact["id"], "name": "Priya Nair"}
    assert activity["deal"]["id"] == deal["id"]
    assert activity["occurred_on"] == TODAY.isoformat()
    assert [a["id"] for a in timeline(client, "contacts", contact["id"])] == [activity["id"]]
    assert [a["id"] for a in timeline(client, "deals", deal["id"])] == [activity["id"]]


def test_activity_on_deal_refuses_another_contact(client, make):
    """ACT-1: an activity on a deal can only go to the deal's main contact."""
    contact = make.contact()
    other = make.contact("Other")
    deal = make.deal(contact_id=contact["id"])
    response = client.post(
        "/api/activities", json={"kind": "note", "description": "Note", "deal_id": deal["id"], "contact_id": other["id"]}
    )
    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]

    same = make.activity("Note", kind="note", deal_id=deal["id"], contact_id=contact["id"])
    assert same["contact"]["id"] == contact["id"]


def test_activity_on_deal_with_no_main_contact_refuses_a_contact(client, make):
    contact = make.contact()
    deal = make.deal()
    response = client.post(
        "/api/activities", json={"kind": "note", "description": "Note", "deal_id": deal["id"], "contact_id": contact["id"]}
    )
    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]


def test_activity_on_contact_belongs_only_to_contact(client, make):
    contact = make.contact()
    activity = make.activity("Note", kind="note", contact_id=contact["id"])
    assert activity["deal"] is None


def test_timeline_newest_first_by_date_then_created(client, make):
    """ACT-2"""
    contact = make.contact()
    make.activity("Old", contact_id=contact["id"], occurred_on="2026-11-01")
    make.activity("Today first", contact_id=contact["id"])
    make.activity("Today second", contact_id=contact["id"])
    make.activity("Middle", contact_id=contact["id"], occurred_on="2026-11-20")
    assert [a["description"] for a in timeline(client, "contacts", contact["id"])] == [
        "Today second",
        "Today first",
        "Middle",
        "Old",
    ]


def test_editing_cant_change_links(client, make):
    """ACT-3"""
    contact = make.contact()
    other = make.contact("Other")
    activity = make.activity(contact_id=contact["id"])
    response = client.patch(f"/api/activities/{activity['id']}", json={"contact_id": other["id"]})
    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]

    edited = client.patch(
        f"/api/activities/{activity['id']}",
        json={"kind": "email", "description": "Edited", "occurred_on": "2026-11-25", "follow_up_on": "2026-12-01"},
    ).json()
    assert edited["kind"] == "email"
    assert edited["description"] == "Edited"
    assert edited["follow_up_on"] == "2026-12-01"
    assert edited["contact"]["id"] == contact["id"]


def test_stage_change_cant_be_edited_or_deleted(client, make):
    """DEL-4"""
    deal = make.deal(stage="new")
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0})
    entry = timeline(client, "deals", deal["id"])[0]
    assert entry["kind"] == "stage_change"
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409
    assert len(timeline(client, "deals", deal["id"])) == 1


def test_users_cant_log_stage_changes(client, make):
    contact = make.contact()
    response = client.post(
        "/api/activities", json={"kind": "stage_change", "description": "x", "contact_id": contact["id"]}
    )
    assert response.status_code == 422


def test_mark_done_and_undone(client, make):
    """ACT-5"""
    contact = make.contact()
    activity = make.activity(contact_id=contact["id"], follow_up_on="2026-11-28")
    assert activity["follow_up_done"] is False
    done = client.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": True}).json()
    assert done["follow_up_done"] is True
    undone = client.patch(f"/api/activities/{activity['id']}", json={"follow_up_done": False}).json()
    assert undone["follow_up_done"] is False


def test_delete_activity(client, make):
    contact = make.contact()
    activity = make.activity(contact_id=contact["id"])
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 200
    assert timeline(client, "contacts", contact["id"]) == []


def test_old_activities_stay_on_old_contact_after_main_contact_changes(client, make):
    """Concern 5"""
    first = make.contact("First")
    second = make.contact("Second")
    deal = make.deal(contact_id=first["id"])
    old = make.activity("Before", deal_id=deal["id"])
    client.patch(f"/api/deals/{deal['id']}", json={"contact_id": second["id"]})
    new = make.activity("After", deal_id=deal["id"])
    assert [a["id"] for a in timeline(client, "contacts", first["id"])] == [old["id"]]
    assert [a["id"] for a in timeline(client, "contacts", second["id"])] == [new["id"]]
    assert {a["id"] for a in timeline(client, "deals", deal["id"])} == {old["id"], new["id"]}
