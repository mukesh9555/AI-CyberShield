"""
Test fixtures. Uses a per-test temporary-file SQLite DB via aiosqlite —
Postgres-specific types (UUID, ENUM) are compiled by SQLAlchemy's generic
variants for SQLite automatically at the ORM layer we've used.
For migration-accuracy tests, point DATABASE_URL at a real disposable
Postgres schema instead (see docs/testing.md, added with Module 2).

IMPORTANT: get_db is overridden to open a NEW session per request, exactly
like production's get_db (see app/db/session.py). An earlier version of
this fixture reused a single shared session across every request in a
test, which masked a real bug: SQLAlchemy's flush() makes pending writes
visible to further queries *within the same session* even without commit(),
but production hands each request a fresh session, where only committed
data is visible. That mismatch let a signup-then-refresh flow pass in
tests while silently failing in production (see CHANGELOG). Do not revert
to a shared session per test without understanding this tradeoff.
"""
import os
import tempfile

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/1")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-not-for-production")

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

import app.models  # noqa: F401  -- register all models on Base.metadata before create_all
from app.db.base import Base
from app.db.session import get_db
from app.main import app  # must be imported last: binds the FastAPI instance to `app`


@pytest_asyncio.fixture
async def db_engine():
    """A fresh temp-file SQLite DB per test, so commits genuinely persist
    across separate sessions the way they do against a real Postgres DB."""
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_async_engine(f"sqlite+aiosqlite:///{path}", echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()
    os.remove(path)


@pytest_asyncio.fixture
async def client(db_engine):
    session_factory = async_sessionmaker(bind=db_engine, expire_on_commit=False)

    async def _override_get_db():
        # New session per call — matches production's get_db dependency.
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()

