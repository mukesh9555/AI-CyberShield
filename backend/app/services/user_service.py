"""
User management business logic — the RBAC-sensitive parts of the app live
here, not in the API layer. Key invariant enforced throughout: an
organization must always retain at least one active OWNER, and only an
OWNER can grant or revoke OWNER status (an ADMIN promoting themselves or a
peer to OWNER would be a privilege-escalation bug, not a feature).
"""
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreateRequest, UserUpdateRequest


class UserManagementError(Exception):
    """Base class for user-management failures the API layer translates to HTTP errors."""


class UserNotFoundError(UserManagementError):
    pass


class EmailAlreadyExistsError(UserManagementError):
    pass


class InsufficientPermissionError(UserManagementError):
    pass


class LastOwnerError(UserManagementError):
    """Raised when an action would leave the organization with zero active owners."""


class UserService:
    def __init__(self, db: AsyncSession):
        self._db = db
        self._users = UserRepository(db)

    async def list_users(
        self, organization_id: uuid.UUID, page: int, page_size: int
    ) -> tuple[list[User], int]:
        offset = (page - 1) * page_size
        items = await self._users.list_in_org(organization_id, offset, page_size)
        total = await self._users.count_in_org(organization_id)
        return items, total

    async def get_user(self, organization_id: uuid.UUID, user_id: uuid.UUID) -> User:
        user = await self._users.get_by_id_in_org(user_id, organization_id)
        if not user:
            raise UserNotFoundError("User not found")
        return user

    async def create_user(self, organization_id: uuid.UUID, payload: UserCreateRequest) -> User:
        # Email is globally unique (see User.email column), not per-org —
        # a duplicate anywhere in the system must be rejected here with a
        # clear error rather than surfacing as a raw DB IntegrityError.
        existing = await self._users.get_by_email(payload.email)
        if existing:
            raise EmailAlreadyExistsError(f"Email {payload.email} is already registered")

        user = User(
            email=payload.email,
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
            role=payload.role,
            organization_id=organization_id,
            is_verified=False,
        )
        user = await self._users.create(user)
        await self._db.commit()
        return user

    async def update_user(
        self,
        organization_id: uuid.UUID,
        actor: User,
        target_user_id: uuid.UUID,
        payload: UserUpdateRequest,
    ) -> User:
        target = await self.get_user(organization_id, target_user_id)
        is_self = actor.id == target.id
        is_privileged_actor = actor.role in (UserRole.OWNER, UserRole.ADMIN)

        if payload.full_name is not None:
            if not (is_self or is_privileged_actor):
                raise InsufficientPermissionError("You can only update your own name")
            target.full_name = payload.full_name

        if payload.role is not None and payload.role != target.role:
            if not is_privileged_actor:
                raise InsufficientPermissionError("Only owners and admins can change roles")
            # Only an OWNER may grant or revoke OWNER status — prevents an
            # ADMIN from promoting a peer (or themselves) to full org control.
            if (payload.role == UserRole.OWNER or target.role == UserRole.OWNER) and actor.role != UserRole.OWNER:
                raise InsufficientPermissionError("Only an owner can change owner-level access")
            if target.role == UserRole.OWNER and payload.role != UserRole.OWNER:
                await self._assert_not_last_owner(organization_id, target.id)
            target.role = payload.role

        if payload.is_active is not None and payload.is_active != target.is_active:
            if not is_privileged_actor:
                raise InsufficientPermissionError("Only owners and admins can change account status")
            if is_self and payload.is_active is False:
                raise UserManagementError("You cannot deactivate your own account")
            if payload.is_active is False and target.role == UserRole.OWNER:
                await self._assert_not_last_owner(organization_id, target.id)
            target.is_active = payload.is_active

        await self._db.flush()
        await self._db.refresh(target)
        await self._db.commit()
        return target

    async def deactivate_user(self, organization_id: uuid.UUID, actor: User, target_user_id: uuid.UUID) -> User:
        """Soft delete — sets is_active=False. Delegates to update_user so
        the last-owner and self-deactivation safeguards apply identically."""
        return await self.update_user(
            organization_id, actor, target_user_id, UserUpdateRequest(is_active=False)
        )

    async def _assert_not_last_owner(self, organization_id: uuid.UUID, excluding_user_id: uuid.UUID) -> None:
        owner_count = await self._users.count_active_owners_in_org(organization_id)
        # excluding_user_id is currently counted as an active owner (we
        # haven't applied the change yet), so 1 remaining means "this IS
        # the last owner" — proceeding would leave the org ownerless.
        if owner_count <= 1:
            raise LastOwnerError(
                "This organization must have at least one active owner. "
                "Promote another user to owner before removing this one."
            )
