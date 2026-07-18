"""
Repository layer: the ONLY place raw SQLAlchemy queries for User live.
Services depend on this interface, never on the DB session directly —
keeps services testable via mocks and swaps persistence without touching logic.
"""
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole


class UserRepository:
    def __init__(self, db: AsyncSession):
        self._db = db

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        result = await self._db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        result = await self._db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def create(self, user: User) -> User:
        self._db.add(user)
        await self._db.flush()
        await self._db.refresh(user)
        return user

    # --- Added for Sprint 6: Org & User Management ---

    async def get_by_id_in_org(self, user_id: uuid.UUID, organization_id: uuid.UUID) -> User | None:
        """Org-scoped lookup — the only safe way to fetch a user for a
        mutating operation, since it can never return a user from another
        tenant even if the caller supplies an arbitrary UUID."""
        result = await self._db.execute(
            select(User).where(User.id == user_id, User.organization_id == organization_id)
        )
        return result.scalar_one_or_none()

    async def list_in_org(
        self, organization_id: uuid.UUID, offset: int, limit: int
    ) -> list[User]:
        result = await self._db.execute(
            select(User)
            .where(User.organization_id == organization_id)
            .order_by(User.created_at.asc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def count_in_org(self, organization_id: uuid.UUID) -> int:
        result = await self._db.execute(
            select(func.count()).select_from(User).where(User.organization_id == organization_id)
        )
        return result.scalar_one()

    async def count_active_owners_in_org(self, organization_id: uuid.UUID) -> int:
        result = await self._db.execute(
            select(func.count())
            .select_from(User)
            .where(
                User.organization_id == organization_id,
                User.role == UserRole.OWNER,
                User.is_active.is_(True),
            )
        )
        return result.scalar_one()

