# Vercel + Railway Deployment

This project is a good fit for:

- Vercel for the Next.js frontend in `/frontend`
- Railway for the FastAPI backend in `/backend`
- Railway PostgreSQL
- Railway Redis

This guide reflects the current platform flow as of July 18, 2026.

## Architecture

- Vercel project
  - Root directory: `frontend`
  - Framework: Next.js
  - Public app URL: your frontend domain
- Railway project
  - Backend service root directory: `/backend`
  - PostgreSQL service
  - Redis service
  - Public API URL: your backend domain

## 1. Prepare the repo

Files already added for this deploy path:

- `backend/railway.toml`
- `backend/.env.production.example`
- `frontend/.env.production.example`

## 2. Deploy the frontend to Vercel

Official Vercel monorepo docs say to create a project per directory and set the project's Root Directory to the app you want to deploy.

### In Vercel

1. Import your Git repository.
2. Create a project for this repo.
3. Set `Root Directory` to `frontend`.
4. Keep the detected framework as `Next.js`.
5. Add this environment variable:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-railway-backend-domain/api/v1
```

6. Deploy.

### After Railway is live

Update `NEXT_PUBLIC_API_BASE_URL` in Vercel to your real Railway backend domain if you used a placeholder first, then redeploy.

## 3. Create the Railway project

Official Railway monorepo docs recommend an Empty Project for isolated monorepos like this one, then setting each service's Root Directory.

### In Railway

1. Create a new `Empty Project`.
2. Add these services:
   - `Backend` as an Empty Service
   - `Postgres` using the PostgreSQL template
   - `Redis` using the Redis template
3. Open the `Backend` service settings.
4. Connect the same Git repository.
5. Set `Root Directory` to `/backend`.
6. Set the config-as-code path to `/backend/railway.toml` if Railway does not detect it automatically.
7. Generate a public domain for the `Backend` service.

## 4. Set Railway backend variables

In the `Backend` service Variables tab, set:

```env
APP_NAME=AI-CyberShield
ENVIRONMENT=production
DEBUG=false
API_V1_PREFIX=/api/v1
DATABASE_URL=${{Postgres.DATABASE_URL}}
REDIS_URL=${{Redis.REDIS_URL}}
JWT_SECRET_KEY=replace-with-a-long-random-secret
CORS_ORIGINS=["https://your-vercel-domain.vercel.app"]
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
BCRYPT_ROUNDS=12
```

If you add a custom frontend domain later, update `CORS_ORIGINS` to include it too, for example:

```env
CORS_ORIGINS=["https://app.yourdomain.com","https://your-project.vercel.app"]
```

## 5. Run the database migration

After the backend service is deployed, run:

```bash
alembic upgrade head
```

You can do that from a Railway shell for the backend service, or by adding a temporary pre-deploy/manual command in the service.

## 6. Verify the backend

Check:

- `https://your-railway-backend-domain/health`
- `https://your-railway-backend-domain/docs` should be disabled in production

Expected:

- `/health` returns `200`
- `/docs` should not be exposed when `ENVIRONMENT=production`

## 7. Wire frontend to backend

Once the Railway backend domain exists:

1. Set or update Vercel:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-railway-backend-domain/api/v1
```

2. Redeploy the Vercel project.

## 8. Final smoke test

Manually test:

1. Open the Vercel frontend.
2. Sign up a new organization.
3. Log out and log back in.
4. Open `/dashboard`.
5. Open `/dashboard/team`.
6. Open `/dashboard/settings`.
7. Confirm cross-origin API calls succeed without CORS errors.

## Known limitations

- Refresh tokens are still stored in browser `localStorage`, not httpOnly cookies
- The old root `docker-compose.yml` includes a Celery worker command for a module not present in this repo; do not use that file for this hosting path
- I have not completed the live deploy from this environment because it would require your Vercel/Railway authentication and networked CLI/dashboard access

## Official references used

- Vercel monorepo root-directory setup: https://vercel.com/docs/monorepos
- Vercel environment variables and environments: https://vercel.com/docs/environment-variables and https://vercel.com/docs/deployments/environments
- Railway isolated monorepo setup: https://docs.railway.com/deployments/monorepo
- Railway FastAPI deploy guide: https://docs.railway.com/guides/fastapi
- Railway variables and service references: https://docs.railway.com/variables and https://docs.railway.com/integrations/api/manage-variables
- Railway config as code and healthchecks: https://docs.railway.com/config-as-code/reference and https://docs.railway.com/deployments/healthchecks
