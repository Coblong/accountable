def test_create_read_update_list(client, make):
    org = make.org("Lumen Labs", website="lumen.example", industry="Fintech", notes="Met at a meetup")
    assert org["id"] > 0
    assert org["website"] == "https://lumen.example"

    read = client.get(f"/api/organizations/{org['id']}").json()
    assert read["name"] == "Lumen Labs"
    assert read["contacts"] == [] and read["deals"] == []

    updated = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Health"}).json()
    assert updated["industry"] == "Health"
    assert updated["notes"] == "Met at a meetup"

    names = [o["name"] for o in client.get("/api/organizations").json()]
    assert names == ["Lumen Labs"]


def test_missing_id_gives_404(client):
    response = client.get("/api/organizations/999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Not found"}
    assert client.patch("/api/organizations/999", json={"name": "X"}).status_code == 404
    assert client.delete("/api/organizations/999").status_code == 404


def test_list_has_counts_and_open_value(client, make):
    """ORG-1"""
    org = make.org("Lumen Labs")
    make.org("Empty Co")
    make.contact("A", organization_id=org["id"])
    make.contact("B", organization_id=org["id"])
    make.deal("Open 1", stage="new", value_pence=100_000, organization_id=org["id"])
    make.deal("Open 2", stage="negotiation", value_pence=250_000, organization_id=org["id"])
    make.deal("Won", stage="won", value_pence=999_999, organization_id=org["id"])

    rows = {o["name"]: o for o in client.get("/api/organizations").json()}
    assert rows["Lumen Labs"]["contact_count"] == 2
    assert rows["Lumen Labs"]["open_deal_count"] == 2
    assert rows["Lumen Labs"]["open_value_pence"] == 350_000
    assert rows["Empty Co"]["contact_count"] == 0
    assert rows["Empty Co"]["open_value_pence"] == 0


def test_read_has_contacts_and_deals(client, make):
    """ORG-2"""
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(organization_id=org["id"], contact_id=contact["id"])
    read = client.get(f"/api/organizations/{org['id']}").json()
    assert [c["id"] for c in read["contacts"]] == [contact["id"]]
    assert [d["id"] for d in read["deals"]] == [deal["id"]]
    assert read["deals"][0]["contact_name"] == "Priya Nair"
