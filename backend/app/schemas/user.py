"""
Request/response contracts for org-scoped user management.
Reuses UserResponse from schemas/auth.py rather than duplicating it.
"""
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.core.validators import validate_password_complexity
from app.models.user import UserRole
from app.schemas.auth import UserResponse


class UserCreateRequest(BaseModel):
    """
    Admin-created user within the caller's own organization.

    KNOWN INTERIM TRADEOFF: there is no email/invite system yet, so the
    admin sets this user's initial password directly and must relay it
    out-of-band. This is not a real invite flow — replace with an
    email-based invite + forced first-login password reset once an email
    service exists. Documented here and in PROJECT_STATE.md so it isn't
    mistaken for a finished feature.
    """

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str = Field(min_length=10, max_length=72)
    role: UserRole = UserRole.ANALYST

    @field_validator("password")
    @classmethod
    def password_complexity(cls, v: str) -> str:
        return validate_password_complexity(v)


class UserUpdateRequest(BaseModel):
    """All fields optional — PATCH semantics, only provided fields change."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    role: UserRole | None = None
    is_active: bool | None = None


class UserListResponse(BaseModel):
    items: list[UserResponse]
    total: int
    page: int
    page_size: int
