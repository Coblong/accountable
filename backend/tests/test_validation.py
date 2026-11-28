"""Field rules from the spec's tables, and the error format (FRM-2)."""


def errors(response):
    assert response.status_code == 422, response.text
    return response.json()["errors"]


def test_empty_or_blank_name_is_refused(client):
    assert "name" in errors(client.post("/api/organizations", json={"name": ""}))
    assert "name" in errors(client.post("/api/organizations", json={"name": "   "}))
    assert "name" in errors(client.post("/api/contacts", json={"name": " "}))
    assert "name" in errors(client.post("/api/deals", json={"name": "", "stage": "new", "value_pence": 0}))


def test_name_is_trimmed(client):
    org = client.post("/api/organizations", json={"name": "  Lumen Labs  "}).json()
    assert org["name"] == "Lumen Labs"


def test_names_over_200_characters_are_refused(client):
    assert errors(client.post("/api/organizations", json={"name": "x" * 201}))["name"] == "Use 200 characters or fewer"
    assert client.post("/api/organizations", json={"name": "x" * 200}).status_code == 201


def test_website_gets_https_and_other_schemes_are_refused(client):
    org = client.post("/api/organizations", json={"name": "Acme", "website": "acme.io"}).json()
    assert org["website"] == "https://acme.io"
    org = client.post("/api/organizations", json={"name": "Acme", "website": "http://acme.io/x"}).json()
    assert org["website"] == "http://acme.io/x"
    assert "website" in errors(client.post("/api/organizations", json={"name": "Acme", "website": "ftp://x"}))
    assert "website" in errors(client.post("/api/organizations", json={"name": "Acme", "website": "not a site"}))


def test_blank_optional_fields_become_null(client):
    org = client.post("/api/organizations", json={"name": "Acme", "website": " ", "industry": ""}).json()
    assert org["website"] is None
    assert org["industry"] is None


def test_invalid_email_is_refused(client):
    assert "email" in errors(client.post("/api/contacts", json={"name": "Ada", "email": "ada@"}))
    contact = client.post("/api/contacts", json={"name": "Ada", "email": "ada@example.com"}).json()
    assert contact["email"] == "ada@example.com"


def test_negative_value_and_probability_over_100_are_refused(client):
    assert "value_pence" in errors(client.post("/api/deals", json={"name": "A", "stage": "new", "value_pence": -1}))
    assert "probability" in errors(
        client.post("/api/deals", json={"name": "A", "stage": "new", "value_pence": 0, "probability": 101})
    )


def test_activity_needs_a_contact_or_a_deal(client):
    response = client.post("/api/activities", json={"kind": "note", "description": "Hello"})
    assert "contact_id" in errors(response)


def test_unknown_organisation_is_refused(client):
    assert "organization_id" in errors(client.post("/api/contacts", json={"name": "Ada", "organization_id": 999}))
    assert "organization_id" in errors(
        client.post("/api/deals", json={"name": "A", "stage": "new", "value_pence": 0, "organization_id": 999})
    )


def test_errors_are_by_field_with_status_422(client):
    response = client.post("/api/organizations", json={"name": "", "website": "ftp://x"})
    assert response.status_code == 422
    body = response.json()
    assert set(body) == {"errors"}
    assert set(body["errors"]) == {"name", "website"}
    assert all(isinstance(message, str) and message for message in body["errors"].values())


def test_update_refuses_null_for_required_field(client, make):
    org = make.org()
    assert "name" in errors(client.patch(f"/api/organizations/{org['id']}", json={"name": None}))
