"""
Organization business logic. Kept separate from UserService even though
both are "org management" — organizations and users have different
lifecycle rules (e.g. only OWNER can rename an org; user role changes
have the last-owner safeguard). Splitting avoids one god-service.
"""
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.organization import Organization
from app.repositories.organization_repository import OrganizationRepository


class OrganizationNotFoundError(Exception):
    pass


class OrganizationService:
    def __init__(self, db: AsyncSession):
        self._db = db
        self._orgs = OrganizationRepository(db)

    async def get(self, organization_id: uuid.UUID) -> Organization:
        org = await self._orgs.get_by_id(organization_id)
        if not org:
            raise OrganizationNotFoundError("Organization not found")
        return org

    async def update_name(self, organization_id: uuid.UUID, name: str) -> Organization:
        org = await self.get(organization_id)
        org = await self._orgs.update_name(org, name)
        await self._db.commit()
        return org
