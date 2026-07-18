import pytest

from tests.helpers import auth_headers, signup


@pytest.mark.asyncio
async def test_get_my_organization(client):
    tokens = await signup(client, org_name="Acme Security")
    resp = await client.get("/api/v1/organizations/me", headers=auth_headers(tokens["access_token"]))
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "Acme Security"
    assert body["is_active"] is True


@pytest.mark.asyncio
async def test_owner_can_rename_organization(client):
    tokens = await signup(client)
    resp = await client.patch(
        "/api/v1/organizations/me",
        json={"name": "Acme Security Renamed"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Acme Security Renamed"


@pytest.mark.asyncio
async def test_non_owner_cannot_rename_organization(client):
    owner_tokens = await signup(client)
    create_resp = await client.post(
        "/api/v1/users",
        json={
            "email": "analyst@acme.example",
            "full_name": "Grace Hopper",
            "password": "StrongPass1",
            "role": "analyst",
        },
        headers=auth_headers(owner_tokens["access_token"]),
    )
    assert create_resp.status_code == 201

    login_resp = await client.post(
        "/api/v1/auth/login", json={"email": "analyst@acme.example", "password": "StrongPass1"}
    )
    analyst_token = login_resp.json()["access_token"]

    resp = await client.patch(
        "/api/v1/organizations/me",
        json={"name": "Hostile Rename"},
        headers=auth_headers(analyst_token),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_organization_endpoints_require_auth(client):
    resp = await client.get("/api/v1/organizations/me")
    assert resp.status_code == 401
