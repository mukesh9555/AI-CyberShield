import re
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.organization import Organization


class OrganizationRepository:
    def __init__(self, db: AsyncSession):
        self._db = db

    async def get_by_id(self, org_id: uuid.UUID) -> Organization | None:
        result = await self._db.execute(select(Organization).where(Organization.id == org_id))
        return result.scalar_one_or_none()

    async def get_by_slug(self, slug: str) -> Organization | None:
        result = await self._db.execute(select(Organization).where(Organization.slug == slug))
        return result.scalar_one_or_none()

    async def create(self, organization: Organization) -> Organization:
        self._db.add(organization)
        await self._db.flush()
        await self._db.refresh(organization)
        return organization

    async def update_name(self, organization: Organization, name: str) -> Organization:
        organization.name = name
        await self._db.flush()
        await self._db.refresh(organization)
        return organization

    @staticmethod
    def slugify(name: str) -> str:
        base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        return f"{base}-{uuid.uuid4().hex[:6]}"
