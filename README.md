# AI-CyberShield

AI-powered SOC (Security Operations Center) platform for multi-tenant B2B SaaS use cases.

> `docs/PROJECT_STATE.md` remains the detailed project history and continuity document. Use `docs/DEPLOYMENT.md` for the live deployment path.

## Stack

| Layer | Choice |
|---|---|
| Backend | FastAPI (Python 3.12), async, Clean Architecture |
| Frontend | Next.js 15 (App Router, TypeScript), Tailwind CSS, shadcn/ui |
| Database | PostgreSQL 16 + pgvector |
| Cache/Queue | Redis |
| Background jobs | Celery planned, not wired for production yet |
| Auth | JWT (access + rotating refresh), row-level multi-tenancy |

## Repository layout

```text
ai-cybershield/
|-- backend/
|-- frontend/
|-- docs/
|   |-- DEPLOYMENT.md
|   `-- PROJECT_STATE.md
|-- docker-compose.yml
`-- docker-compose.prod.yml
```

## Local development

### Backend

```bash
cd backend
cp .env.example .env
cd ..
docker compose up -d postgres redis
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Runs at `http://localhost:8000`.

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Runs at `http://localhost:3000`.

## Verification commands

- Backend tests: `pytest tests/ -v`
- Frontend tests: `npm run test`
- Frontend typecheck: `npm run typecheck`
- Frontend lint: `npm run lint`
- Frontend production build: `npm run build`

## Frontend status

- `/login` and `/signup` are implemented
- Dashboard, team management, and org settings pages are implemented
- Refresh tokens are still stored in `localStorage` as a known interim tradeoff

## Deployment

- `docker-compose.yml` is development-oriented
- `docker-compose.prod.yml` is the production stack file
- See `docs/DEPLOYMENT.md` for the live deployment checklist and startup steps
- For the requested hosted split, see `docs/VERCEL_RAILWAY_DEPLOY.md`
- For the current Render-based backend path, see `docs/RENDER_DEPLOY.md`

## Guardrails

- Do not rename `organization_id`, existing table names, or API routes without explicit approval
- Add new Alembic revisions instead of editing merged migrations
- Run both test suites before shipping changes
