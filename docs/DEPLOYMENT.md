# Deployment Guide

This project is now set up for a basic production deployment using Docker Compose on a single VM.

## What is ready

- Backend container: `backend/Dockerfile`
- Frontend container: `frontend/Dockerfile`
- Production stack file: `docker-compose.prod.yml`
- Production env templates:
  - `backend/.env.production.example`
  - `frontend/.env.production.example`

## Important note about the existing compose file

`docker-compose.yml` is for development. It uses bind mounts, `--reload`, and includes a Celery worker command that points to `app.core.celery_app`, which is not present in this repository.

For live deployment, use `docker-compose.prod.yml`.

## Required values before deploying

Copy the templates:

```bash
cp backend/.env.production.example backend/.env.production
cp frontend/.env.production.example frontend/.env.production
```

Then replace:

- `backend/.env.production`
  - `DATABASE_URL`
  - `REDIS_URL`
  - `JWT_SECRET_KEY`
  - `CORS_ORIGINS`
- `frontend/.env.production`
  - `NEXT_PUBLIC_API_BASE_URL`

## Start the production stack

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Run database migrations:

```bash
docker compose -f docker-compose.prod.yml exec backend alembic upgrade head
```

## Recommended network layout

- Put Nginx or Caddy in front of the containers
- Expose only ports `80` and `443` publicly
- Route your frontend domain to port `3000`
- Route your backend domain to port `8000`
- Terminate HTTPS at the reverse proxy

Example:

- Frontend: `https://app.yourdomain.com`
- Backend: `https://api.yourdomain.com`

In that case:

- `frontend/.env.production`
  - `NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api/v1`
- `backend/.env.production`
  - `CORS_ORIGINS=["https://app.yourdomain.com"]`

## Deployment checklist

- Set a strong `JWT_SECRET_KEY`
- Use a real Postgres password
- Confirm DNS is pointed to your server
- Confirm the reverse proxy is serving valid TLS certificates
- Run `alembic upgrade head`
- Verify backend health at `/health`
- Verify signup, login, dashboard load, and team/settings flows manually

## Current limitations to know before going live

- Refresh tokens are stored in browser `localStorage`, not httpOnly cookies yet
- Redis is required by config, even though no active Celery workload is implemented yet
- No reverse proxy config is included in this repository
- I could not run full backend/frontend test suites in this environment because Python and Docker are not installed here
