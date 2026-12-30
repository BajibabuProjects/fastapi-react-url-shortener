# FastAPI React URL Shortener

A React and TypeScript frontend with a FastAPI backend. Links are stored in SQLite, expire after 24 hours, and work for visitors using another browser or device when the application is deployed at a reachable address.

## Architecture

```text
Browser → Nginx (:8080) ── /          → React static assets
                       ├─ /api/*    → FastAPI (:8000) → SQLite volume
                       └─ /r/:code  → FastAPI → HTTP 302 to destination
```

The backend owns URL validation, code generation, persistence, expiry, and click counts. Node.js is used to build the frontend; the running services are Nginx and Python/Uvicorn.

```text
frontend/       React source, public assets, npm manifests, Vite/TypeScript configs
                and the frontend Dockerfile/Nginx configuration
backend/        FastAPI application, tests, requirements and backend Dockerfile
compose.yaml    Runs both services with a persistent database volume
```

History belongs to an anonymous browser session stored in an HttpOnly, SameSite=Lax cookie. The history endpoint does not expose other sessions' links. Opening a short link does not require that cookie. Clearing cookies loses access to your history, but existing public links remain usable until they expire. This is not an account/login system.

## Run with Docker

Requires Docker Engine/Desktop with Docker Compose v2.

```sh
docker compose up --build -d
```

- Application: http://localhost:8080
- Interactive API docs: http://localhost:8080/api/docs
- Health: http://localhost:8080/api/health

If port 8080 is occupied:

```sh
APP_PORT=8090 docker compose up --build -d
```

Copy `.env.example` to `.env` to persist configuration. When deploying behind HTTPS, set `COOKIE_SECURE=true`. Only the frontend port is published; FastAPI is reachable through Nginx on the internal Compose network. Backend health checks gate frontend startup.

```sh
docker compose ps
docker compose logs -f
docker compose down
```

The named `link-data` volume preserves the database across container restarts, rebuilds, and `docker compose down`. **`docker compose down -v` deletes that volume and its links.**

For public sharing, deploy the stack on a reachable host/domain with HTTPS. A `localhost` link can only be used on the machine where the stack runs. The frontend derives shareable links from the public browser origin, so no hard-coded hostname is needed.

## Local development

Requires Python 3.12+ and Node.js 22+.

Run these commands from the repository root:

```sh
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements-dev.txt
python -m uvicorn backend.app.main:app --reload --port 8000
```

In a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:8080. Vite proxies `/api` and `/r` to the backend at `127.0.0.1:8000`, keeping cookies and requests on the same browser origin. `npm run preview` also uses this proxy and requires the backend to be running.

The default local database is `data/links.db`. Set `DATABASE_PATH` before starting Uvicorn to use another path. Docker sets it to `/app/data/links.db`.

## API

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/api/urls` | Create a link, or reuse an unexpired link for the same destination/session |
| GET | `/api/urls` | Return the session's latest 50 active links, newest first |
| GET | `/r/{shortCode}` | Record a click and return an HTTP 302 redirect |
| GET | `/api/health` | Check API and database readiness |
| GET | `/api/docs` | Interactive OpenAPI documentation |

Example (use the same cookie file for creation and history):

```sh
curl -c /tmp/link-shortener.cookies \
  -H 'Content-Type: application/json' \
  -d '{"originalUrl":"https://example.com"}' \
  http://localhost:8080/api/urls

curl -b /tmp/link-shortener.cookies http://localhost:8080/api/urls
```

Responses contain `id`, `originalUrl`, `shortCode`, `createdAt`, `expiresAt`, and `clicks`. Dates are UTC ISO 8601 strings. New links return 201; duplicate active destinations in the same session return 200 without extending expiry. Invalid requests return 422, missing codes return 404, and expired codes return 410.

Only HTTP and HTTPS destinations are accepted. A missing scheme defaults to HTTPS. URLs with credentials or unescaped whitespace are rejected. Eight-character codes have a database uniqueness constraint and generation retries on collision. Click updates are atomic, and redirect responses are not cached. Clicks count redirect requests, including automated clients; they do not represent unique visitors.

## Checks

```sh
npm --prefix frontend run build
npm --prefix frontend run lint
npm --prefix frontend run typecheck
backend/.venv/bin/python -m pytest backend/tests -q
docker compose config --quiet
docker compose build
```

Backend tests use isolated temporary databases. They cover validation, duplicates, session isolation, public redirects, expiry, persistence across app instances, code collisions, concurrent click updates, cookies, and health/docs.

## Scope and next steps

This version is a single-instance application with SQLite on a local persistent volume. Keep one backend service and one volume; use PostgreSQL and migrations before scaling across hosts. Expired rows are retained but cannot redirect and are excluded from history. Plan database backups and eventual pruning as the dataset grows.

Accounts, custom aliases, deletion, detailed analytics, and abuse protection/rate limiting are not implemented yet. Existing links from the old browser-only version are not automatically imported.

Implementation references: [FastAPI Docker deployment](https://fastapi.tiangolo.com/deployment/docker/) and [Docker Compose health/startup ordering](https://docs.docker.com/compose/how-tos/startup-order/).
