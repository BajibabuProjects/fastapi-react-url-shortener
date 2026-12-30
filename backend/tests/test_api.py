from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
import sqlite3
import time

from fastapi.testclient import TestClient
import pytest

from backend.app import main


@pytest.fixture
def database_path(tmp_path):
    return str(tmp_path / "links.db")


@pytest.fixture
def client(database_path):
    with TestClient(main.create_app(database_path)) as client:
        yield client


def create_link(client, destination="example.com"):
    response = client.post("/api/urls", json={"originalUrl": destination})
    assert response.status_code == 201
    return response.json()


def test_create_normalizes_url_and_sets_session(client):
    url = create_link(client)
    assert url["originalUrl"] == "https://example.com/"
    assert len(url["shortCode"]) == 8
    assert url["clicks"] == 0
    assert datetime.fromisoformat(url["expiresAt"]) - datetime.fromisoformat(
        url["createdAt"]
    ) == timedelta(hours=24)
    assert main.COOKIE_NAME in client.cookies
    response = client.post("/api/urls", json={"originalUrl": "example.org"})
    assert "HttpOnly" in response.headers["set-cookie"]
    assert "SameSite=lax" in response.headers["set-cookie"]


def test_duplicate_reuses_code_and_expiry(client):
    first = create_link(client)
    response = client.post("/api/urls", json={"originalUrl": "https://example.com/"})
    assert response.status_code == 200
    assert response.json() == first
    assert len(client.get("/api/urls").json()) == 1


@pytest.mark.parametrize("destination", [
    "", "https://", "ftp://example.com", "javascript:alert(1)",
    "https://user:password@example.com", "https://example.com/a b", "a" * 5000,
])
def test_invalid_destinations_are_rejected(client, destination):
    assert client.post("/api/urls", json={"originalUrl": destination}).status_code == 422
    assert client.get("/api/urls").json() == []


def test_public_redirect_and_private_history(client, database_path):
    url = create_link(client)
    with TestClient(main.create_app(database_path)) as visitor:
        assert visitor.get("/api/urls").json() == []
        response = visitor.get(f"/r/{url['shortCode']}", follow_redirects=False)
        assert response.status_code == 302
        assert response.headers["location"] == url["originalUrl"]
        assert response.headers["cache-control"] == "no-store"
        create_link(visitor, "example.org")
        assert len(visitor.get("/api/urls").json()) == 1
    history = client.get("/api/urls").json()
    assert len(history) == 1
    assert history[0]["clicks"] == 1


def test_unknown_and_expired_codes(client, database_path):
    assert client.get("/r/missing", follow_redirects=False).status_code == 404
    url = create_link(client)
    with sqlite3.connect(database_path) as connection:
        connection.execute("UPDATE urls SET expires_at = ?", (time.time() - 1,))
    response = client.get(f"/r/{url['shortCode']}", follow_redirects=False)
    assert response.status_code == 410
    assert "expired" in response.text
    assert client.get("/api/urls").json() == []
    replacement = create_link(client)
    assert replacement["shortCode"] != url["shortCode"]


def test_database_survives_app_restart(client, database_path):
    url = create_link(client)
    cookie = client.cookies.get(main.COOKIE_NAME)
    with TestClient(main.create_app(database_path)) as restarted:
        restarted.cookies.set(main.COOKIE_NAME, cookie)
        assert restarted.get("/api/urls").json() == [url]
        assert restarted.get(f"/r/{url['shortCode']}", follow_redirects=False).status_code == 302


def test_code_collision_is_retried(client, monkeypatch):
    codes = iter(["samecode", "samecode", "newcode1"])
    monkeypatch.setattr(main, "generate_short_code", lambda: next(codes))
    first = create_link(client)
    second = create_link(client, "example.org")
    assert first["shortCode"] == "samecode"
    assert second["shortCode"] == "newcode1"


def test_code_allocation_failure_returns_503(client, monkeypatch):
    monkeypatch.setattr(main, "generate_short_code", lambda: "samecode")
    create_link(client)
    assert client.post("/api/urls", json={"originalUrl": "example.org"}).status_code == 503
    assert len(client.get("/api/urls").json()) == 1


def test_concurrent_clicks_are_not_lost(client):
    url = create_link(client)
    with ThreadPoolExecutor(max_workers=8) as pool:
        responses = list(pool.map(
            lambda _: client.get(f"/r/{url['shortCode']}", follow_redirects=False), range(20)
        ))
    assert all(response.status_code == 302 for response in responses)
    assert client.get("/api/urls").json()[0]["clicks"] == 20


def test_secure_cookie_setting(client, monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "true")
    response = client.post("/api/urls", json={"originalUrl": "example.com"})
    assert "; Secure" in response.headers["set-cookie"]


def test_health_and_openapi(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    schema = client.get("/api/openapi.json").json()
    assert "/api/urls" in schema["paths"]
    assert client.get("/api/docs").status_code == 200
