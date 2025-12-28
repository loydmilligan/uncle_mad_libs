"""Integration test helpers."""
from typing import Dict

from fastapi.testclient import TestClient


def get_auth_headers(client: TestClient, email: str, password: str) -> Dict[str, str]:
    """Login and return Authorization header."""
    response = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200, response.text

    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
