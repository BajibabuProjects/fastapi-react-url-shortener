"""Persistent URL shortening API and public HTTP redirects."""

from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import secrets
import sqlite3
import string
import time
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel, Field, HttpUrl, field_validator

COOKIE_NAME = "link_session"
LINK_LIFETIME = 24 * 60 * 60


class CreateUrl(BaseModel):
    originalUrl: HttpUrl = Field(max_length=4096)

    @field_validator("originalUrl", mode="before")
    @classmethod
    def normalize_url(cls, value):
        if not isinstance(value, str):
            raise ValueError("Enter a valid HTTP or HTTPS URL")
        value = value.strip()
        if not value or any(char.isspace() or ord(char) < 32 for char in value):
            raise ValueError("URLs cannot be empty or contain whitespace")
        if "://" not in value:
            value = "https://" + value
        return value

    @field_validator("originalUrl")
    @classmethod
    def reject_credentials(cls, value):
        if value.username or value.password:
            raise ValueError("URLs containing credentials are not supported")
        return value


class ShortenedUrl(BaseModel):
    id: str
    originalUrl: str
    shortCode: str
    createdAt: datetime
    expiresAt: datetime
    clicks: int


def serialize(row: sqlite3.Row) -> ShortenedUrl:
    return ShortenedUrl(
        id=row["id"],
        originalUrl=row["original_url"],
        shortCode=row["short_code"],
        createdAt=datetime.fromtimestamp(row["created_at"], timezone.utc),
        expiresAt=datetime.fromtimestamp(row["expires_at"], timezone.utc),
        clicks=row["clicks"],
    )


def generate_short_code() -> str:
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(8))


def create_app(database_path: str | None = None) -> FastAPI:
    db_path = Path(database_path or os.getenv("DATABASE_PATH", "data/links.db"))

    @contextmanager
    def database():
        connection = sqlite3.connect(db_path, timeout=10)
        connection.row_factory = sqlite3.Row
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        db_path.parent.mkdir(parents=True, exist_ok=True)
        with database() as connection:
            connection.execute("PRAGMA journal_mode=WAL")
            connection.executescript("""
                CREATE TABLE IF NOT EXISTS urls (
                    id TEXT PRIMARY KEY,
                    short_code TEXT NOT NULL UNIQUE,
                    original_url TEXT NOT NULL,
                    owner TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL,
                    clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0)
                );
                CREATE INDEX IF NOT EXISTS urls_owner_created
                    ON urls(owner, created_at DESC);
                CREATE INDEX IF NOT EXISTS urls_owner_destination
                    ON urls(owner, original_url, expires_at);
            """)
        yield

    app = FastAPI(
        title="Link Shortener API",
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/api/docs",
        redoc_url=None,
        openapi_url="/api/openapi.json",
    )

    @app.middleware("http")
    async def disable_caching(request: Request, call_next):
        response = await call_next(request)
        # Every visit must reach the server to enforce expiry and count clicks.
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.get("/api/health")
    def health():
        with database() as connection:
            connection.execute("SELECT 1 FROM urls LIMIT 1")
        return {"status": "ok"}

    @app.post("/api/urls", response_model=ShortenedUrl, status_code=201)
    def shorten_url(payload: CreateUrl, request: Request, response: Response):
        owner = request.cookies.get(COOKIE_NAME) or secrets.token_urlsafe(32)
        now = time.time()
        destination = str(payload.originalUrl)
        with database() as connection:
            # Concurrent submissions from a session must reuse the same live link.
            connection.execute("BEGIN IMMEDIATE")
            row = connection.execute(
                "SELECT * FROM urls WHERE owner = ? AND original_url = ? "
                "AND expires_at > ? ORDER BY created_at DESC LIMIT 1",
                (owner, destination, now),
            ).fetchone()
            if row is not None:
                response.status_code = 200
            else:
                for _ in range(10):
                    code = generate_short_code()
                    try:
                        connection.execute(
                            "INSERT INTO urls "
                            "(id, short_code, original_url, owner, created_at, expires_at) "
                            "VALUES (?, ?, ?, ?, ?, ?)",
                            (str(uuid4()), code, destination, owner, now, now + LINK_LIFETIME),
                        )
                    except sqlite3.IntegrityError:
                        continue
                    row = connection.execute(
                        "SELECT * FROM urls WHERE short_code = ?", (code,)
                    ).fetchone()
                    break
                else:
                    raise HTTPException(503, "Could not allocate a link. Please retry.")

        response.set_cookie(
            COOKIE_NAME,
            owner,
            max_age=30 * 24 * 60 * 60,
            httponly=True,
            secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
            samesite="lax",
        )
        return serialize(row)

    @app.get("/api/urls", response_model=list[ShortenedUrl])
    def list_urls(request: Request):
        owner = request.cookies.get(COOKIE_NAME)
        if not owner:
            return []
        with database() as connection:
            rows = connection.execute(
                "SELECT * FROM urls WHERE owner = ? AND expires_at > ? "
                "ORDER BY created_at DESC LIMIT 50",
                (owner, time.time()),
            ).fetchall()
        return [serialize(row) for row in rows]

    @app.get("/r/{short_code}", response_class=RedirectResponse)
    def redirect(short_code: str):
        with database() as connection:
            connection.execute("BEGIN IMMEDIATE")
            row = connection.execute(
                "SELECT * FROM urls WHERE short_code = ?", (short_code,)
            ).fetchone()
            if row is None or row["expires_at"] <= time.time():
                expired = row is not None
                message = "This link has expired" if expired else "Link not found"
                return HTMLResponse(
                    "<!doctype html><html lang='en'><meta charset='utf-8'>"
                    "<meta name='viewport' content='width=device-width, initial-scale=1'>"
                    f"<title>{message}</title><body><h1>{message}</h1>"
                    "<p>The link is unavailable. Links expire after 24 hours.</p>"
                    "<a href='/'>Create a new short link</a></body></html>",
                    status_code=410 if expired else 404,
                )
            connection.execute(
                "UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?", (short_code,)
            )
        return RedirectResponse(row["original_url"], status_code=302)

    return app


app = create_app()
