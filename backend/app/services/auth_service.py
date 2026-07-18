"""
Auth business logic. Orchestrates repositories; contains zero raw SQL and
zero HTTP concerns (those live in api/v1/auth.py). This separation is what
makes the logic unit-testable without spinning up FastAPI or a real DB.
"""
from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.organization import Organization
from app.models.refresh_token import RefreshToken
from app.models.user import User, UserRole
from app.repositories.organization_repository import OrganizationRepository
from app.repositories.refresh_token_repository import RefreshTokenRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, OrganizationSignupRequest, TokenResponse

settings = get_settings()


class AuthError(Exception):
    """Base class for auth failures the API layer translates to HTTP errors."""


class InvalidCredentialsError(AuthError):
    pass


class EmailAlreadyExistsError(AuthError):
    pass


class InvalidRefreshTokenError(AuthError):
    pass


class AuthService:
    def __init__(self, db: AsyncSession):
        self._db = db
        self._users = UserRepository(db)
        self._orgs = OrganizationRepository(db)
        self._tokens = RefreshTokenRepository(db)

    async def signup_organization(self, payload: OrganizationSignupRequest) -> tuple[User, TokenResponse]:
        """Creates a new tenant (Organization) plus its first user as OWNER."""
        existing = await self._users.get_by_email(payload.email)
        if existing:
            raise EmailAlreadyExistsError(f"Email {payload.email} is already registered")

        organization = Organization(
            name=payload.organization_name,
            slug=self._orgs.slugify(payload.organization_name),
        )
        organization = await self._orgs.create(organization)

        user = User(
            email=payload.email,
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
            role=UserRole.OWNER,
            organization_id=organization.id,
            is_verified=False,  # email verification flow lands in a later module
        )
        user = await self._users.create(user)

        tokens = await self._issue_tokens(user)
        await self._db.commit()  # single transaction: org + user + refresh_token together
        return user, tokens

    async def login(self, payload: LoginRequest) -> tuple[User, TokenResponse]:
        user = await self._users.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise InvalidCredentialsError("Invalid email or password")
        if not user.is_active:
            raise InvalidCredentialsError("Account is deactivated")

        tokens = await self._issue_tokens(user)
        await self._db.commit()
        return user, tokens

    async def refresh(self, raw_refresh_token: str) -> TokenResponse:
        payload = decode_token(raw_refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise InvalidRefreshTokenError("Invalid or expired refresh token")

        token_hash = hash_token(raw_refresh_token)
        stored = await self._tokens.get_by_hash(token_hash)
        if not stored:
            raise InvalidRefreshTokenError("Refresh token revoked or expired")

        expires_at = stored.expires_at
        if expires_at.tzinfo is None:
            # Some drivers (e.g. SQLite/aiosqlite) drop tzinfo on read even
            # when the column is declared timezone-aware; the value is
            # always stored/interpreted as UTC, so we reattach it here.
            expires_at = expires_at.replace(tzinfo=timezone.utc)

        if stored.revoked or expires_at < datetime.now(timezone.utc):
            raise InvalidRefreshTokenError("Refresh token revoked or expired")

        user = await self._users.get_by_id(stored.user_id)
        if not user or not user.is_active:
            raise InvalidRefreshTokenError("User not found or inactive")

        # Rotate: revoke the used token, issue a brand new pair
        await self._tokens.revoke(stored.id)
        tokens = await self._issue_tokens(user)
        await self._db.commit()
        return tokens

    async def logout(self, raw_refresh_token: str) -> None:
        token_hash = hash_token(raw_refresh_token)
        stored = await self._tokens.get_by_hash(token_hash)
        if stored:
            await self._tokens.revoke(stored.id)
            await self._db.commit()

    async def _issue_tokens(self, user: User) -> TokenResponse:
        access = create_access_token(str(user.id), str(user.organization_id), user.role.value)
        refresh = create_refresh_token(str(user.id), str(user.organization_id), user.role.value)

        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        await self._tokens.create(
            RefreshToken(token_hash=hash_token(refresh), user_id=user.id, expires_at=expires_at)
        )
        return TokenResponse(access_token=access, refresh_token=refresh)
