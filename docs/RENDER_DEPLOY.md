# Render Deployment Guide

This is the recommended Render path for the current codebase.

## What changed already

- `backend/Dockerfile` already uses Render's dynamic `PORT`
- `REDIS_URL` is optional for the current web app runtime
- `backend/.python-version` is pinned to `3.12`

## Create services

1. Create a `PostgreSQL` service on Render
2. Create a `Web Service` from this repo
3. Choose the `Free` instance type for the backend if that fits your usage

You do not need Redis for the current backend deploy.

## Backend service settings

- Repo: `mukesh9555/AI-CyberShield`
- Root Directory: `backend`

If Render uses Docker automatically, that is fine. The backend Dockerfile is ready.

## Environment variables

Add these before deploying:

- `APP_NAME=AI-CyberShield`
- `ENVIRONMENT=production`
- `DEBUG=false`
- `API_V1_PREFIX=/api/v1`
- `JWT_SECRET_KEY=<long random secret>`
- `ACCESS_TOKEN_EXPIRE_MINUTES=15`
- `REFRESH_TOKEN_EXPIRE_DAYS=7`
- `BCRYPT_ROUNDS=12`
- `CORS_ORIGINS=["https://ai-cyber-shield-sage.vercel.app"]`

## Important: database URL format

Render often shows the external Postgres URL in this format:

```text
postgres://user:password@host:5432/database
```

This backend uses SQLAlchemy async with `asyncpg`, so the value used by the app should be:

```text
postgresql+asyncpg://user:password@host:5432/database
```

So if Render gives you `postgres://...`, convert it by replacing only the prefix:

- from: `postgres://`
- to: `postgresql+asyncpg://`

Then set:

- `DATABASE_URL=postgresql+asyncpg://...`

Do not type the rest manually. Copy the Render URL exactly and only change the prefix.

## Redis

Skip `REDIS_URL` for now.

The current FastAPI app does not use Redis at startup, and the settings now allow it to be absent.

## Deploy

After variables are added, click `Deploy Web Service`.

## After deploy

Open the backend URL and check:

- `/health`

Then open a Render shell and run:

```bash
alembic upgrade head
```

## Final step

After the backend is healthy, update Vercel:

- `NEXT_PUBLIC_API_BASE_URL=https://your-render-backend.onrender.com/api/v1`

Then redeploy the frontend and test signup/login/dashboard.
