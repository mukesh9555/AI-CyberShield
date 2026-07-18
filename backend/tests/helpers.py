"""
Shared test helpers for Sprint 6. Kept separate from conftest.py fixtures
(which are DB/client plumbing) — these are just thin request wrappers.
"""


async def signup(client, *, org_name="Acme Security", full_name="Ada Lovelace", email="ada@acme.example", password="StrongPass1"):
    resp = await client.post(
        "/api/v1/auth/signup",
        json={
            "organization_name": org_name,
            "full_name": full_name,
            "email": email,
            "password": password,
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}
