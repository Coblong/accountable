def test_create_read_update_list(client, make):
    org = make.org()
    contact = make.contact("Priya Nair", email="priya@example.com", job_title="Founder", organization_id=org["id"])
    assert contact["status"] == "lead"  # a new contact starts as a lead
    assert contact["organization"] == {"id": org["id"], "name": "Lumen Labs"}

    updated = client.patch(f"/api/contacts/{contact['id']}", json={"status": "customer", "phone": "07700 900123"}).json()
    assert updated["status"] == "customer"
    assert updated["phone"] == "07700 900123"
    assert updated["email"] == "priya@example.com"

    rows = client.get("/api/contacts").json()
    assert rows[0]["organization_name"] == "Lumen Labs"


def test_contact_saves_with_no_organisation(client, make):
    contact = make.contact("Tomasz Wren")
    assert contact["organization_id"] is None
    assert contact["organization"] is None


def test_missing_id_gives_404(client):
    assert client.get("/api/contacts/999").status_code == 404


def test_list_filters_by_status(client, make):
    """CON-2"""
    make.contact("Lead A")
    make.contact("Qual B", status="qualified")
    make.contact("Cust C", status="customer")
    make.contact("Cust D", status="customer")
    assert [c["name"] for c in client.get("/api/contacts?status=customer").json()] == ["Cust C", "Cust D"]
    assert [c["name"] for c in client.get("/api/contacts?status=lead").json()] == ["Lead A"]
    assert len(client.get("/api/contacts").json()) == 4
    assert client.get("/api/contacts?status=nobody").status_code == 422


def test_read_has_deals_and_timeline(client, make):
    """CON-3"""
    contact = make.contact()
    deal = make.deal(contact_id=contact["id"])
    make.activity("Intro", kind="note", contact_id=contact["id"])
    read = client.get(f"/api/contacts/{contact['id']}").json()
    assert [d["id"] for d in read["deals"]] == [deal["id"]]
    assert [a["description"] for a in read["timeline"]] == ["Intro"]
