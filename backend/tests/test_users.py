import pytest

from tests.helpers import auth_headers, signup


async def create_member(client, owner_token, *, email, full_name="Test User", role="analyst", password="StrongPass1"):
    resp = await client.post(
        "/api/v1/users",
        json={"email": email, "full_name": full_name, "password": password, "role": role},
        headers=auth_headers(owner_token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


async def login(client, email, password="StrongPass1"):
    resp = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


@pytest.mark.asyncio
async def test_list_users_includes_self(client):
    tokens = await signup(client, email="owner@acme.example")
    resp = await client.get("/api/v1/users", headers=auth_headers(tokens["access_token"]))
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 1
    assert body["items"][0]["email"] == "owner@acme.example"


@pytest.mark.asyncio
async def test_owner_can_create_user(client):
    tokens = await signup(client, email="owner@acme.example")
    member = await create_member(client, tokens["access_token"], email="analyst@acme.example")
    assert member["role"] == "analyst"
    assert member["is_active"] is True


@pytest.mark.asyncio
async def test_analyst_cannot_create_user(client):
    tokens = await signup(client, email="owner@acme.example")
    await create_member(client, tokens["access_token"], email="analyst@acme.example")
    analyst_token = await login(client, "analyst@acme.example")

    resp = await client.post(
        "/api/v1/users",
        json={"email": "other@acme.example", "full_name": "Other", "password": "StrongPass1", "role": "viewer"},
        headers=auth_headers(analyst_token),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_duplicate_email_on_create_rejected(client):
    tokens = await signup(client, email="owner@acme.example")
    resp = await client.post(
        "/api/v1/users",
        json={"email": "owner@acme.example", "full_name": "Dup", "password": "StrongPass1", "role": "viewer"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_user_cannot_see_users_in_another_org(client):
    org_a = await signup(client, org_name="Org A", email="a-owner@acme.example")
    org_b = await signup(client, org_name="Org B", email="b-owner@beta.example")

    b_member = await create_member(client, org_b["access_token"], email="b-analyst@beta.example")

    # Org A's owner must not be able to fetch a user belonging to Org B,
    # even with a syntactically valid UUID for that user.
    resp = await client.get(
        f"/api/v1/users/{b_member['id']}", headers=auth_headers(org_a["access_token"])
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_self_can_update_own_full_name(client):
    tokens = await signup(client, email="owner@acme.example")
    me_resp = await client.get("/api/v1/auth/me", headers=auth_headers(tokens["access_token"]))
    my_id = me_resp.json()["id"]

    resp = await client.patch(
        f"/api/v1/users/{my_id}",
        json={"full_name": "New Name"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "New Name"


@pytest.mark.asyncio
async def test_analyst_cannot_rename_another_user(client):
    tokens = await signup(client, email="owner@acme.example")
    member = await create_member(client, tokens["access_token"], email="analyst1@acme.example")
    member2 = await create_member(client, tokens["access_token"], email="analyst2@acme.example")
    analyst1_token = await login(client, "analyst1@acme.example")

    resp = await client.patch(
        f"/api/v1/users/{member2['id']}",
        json={"full_name": "Hostile Rename"},
        headers=auth_headers(analyst1_token),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_admin_cannot_promote_to_owner(client):
    tokens = await signup(client, email="owner@acme.example")
    admin = await create_member(client, tokens["access_token"], email="admin@acme.example", role="admin")
    admin_token = await login(client, "admin@acme.example")

    resp = await client.patch(
        f"/api/v1/users/{admin['id']}",
        json={"role": "owner"},
        headers=auth_headers(admin_token),
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_owner_can_promote_to_owner(client):
    tokens = await signup(client, email="owner@acme.example")
    member = await create_member(client, tokens["access_token"], email="analyst@acme.example")

    resp = await client.patch(
        f"/api/v1/users/{member['id']}",
        json={"role": "owner"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert resp.status_code == 200
    assert resp.json()["role"] == "owner"


@pytest.mark.asyncio
async def test_cannot_demote_last_owner(client):
    tokens = await signup(client, email="owner@acme.example")
    me_resp = await client.get("/api/v1/auth/me", headers=auth_headers(tokens["access_token"]))
    my_id = me_resp.json()["id"]

    # Sole owner tries to demote themselves — must be blocked, or the org
    # would end up with zero owners and become unmanageable.
    resp = await client.patch(
        f"/api/v1/users/{my_id}",
        json={"role": "admin"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_can_demote_owner_when_another_owner_exists(client):
    tokens = await signup(client, email="owner1@acme.example")
    member = await create_member(client, tokens["access_token"], email="owner2@acme.example")

    promote_resp = await client.patch(
        f"/api/v1/users/{member['id']}",
        json={"role": "owner"},
        headers=auth_headers(tokens["access_token"]),
    )
    assert promote_resp.status_code == 200

    owner2_token = await login(client, "owner2@acme.example")
    me_resp = await client.get("/api/v1/auth/me", headers=auth_headers(tokens["access_token"]))
    owner1_id = me_resp.json()["id"]

    demote_resp = await client.patch(
        f"/api/v1/users/{owner1_id}",
        json={"role": "admin"},
        headers=auth_headers(owner2_token),
    )
    assert demote_resp.status_code == 200
    assert demote_resp.json()["role"] == "admin"


@pytest.mark.asyncio
async def test_cannot_deactivate_self(client):
    tokens = await signup(client, email="owner@acme.example")
    me_resp = await client.get("/api/v1/auth/me", headers=auth_headers(tokens["access_token"]))
    my_id = me_resp.json()["id"]

    resp = await client.delete(f"/api/v1/users/{my_id}", headers=auth_headers(tokens["access_token"]))
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_cannot_deactivate_last_owner_via_another_admin(client):
    tokens = await signup(client, email="owner@acme.example")
    admin = await create_member(client, tokens["access_token"], email="admin@acme.example", role="admin")
    me_resp = await client.get("/api/v1/auth/me", headers=auth_headers(tokens["access_token"]))
    owner_id = me_resp.json()["id"]
    admin_token = await login(client, "admin@acme.example")

    resp = await client.delete(f"/api/v1/users/{owner_id}", headers=auth_headers(admin_token))
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_owner_can_deactivate_analyst(client):
    tokens = await signup(client, email="owner@acme.example")
    member = await create_member(client, tokens["access_token"], email="analyst@acme.example")

    resp = await client.delete(
        f"/api/v1/users/{member['id']}", headers=auth_headers(tokens["access_token"])
    )
    assert resp.status_code == 200
    assert resp.json()["is_active"] is False

    # A deactivated user must not be able to log in.
    login_resp = await client.post(
        "/api/v1/auth/login", json={"email": "analyst@acme.example", "password": "StrongPass1"}
    )
    assert login_resp.status_code == 401
