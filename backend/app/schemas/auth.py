"""
Request/response contracts for the auth API. Kept separate from ORM models
so internal DB shape can evolve without breaking the public API contract.
"""
import uuid

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.user import UserRole


class OrganizationSignupRequest(BaseModel):
    """First user of a new org — creates both org and owner user."""
    organization_name: str = Field(min_length=2, max_length=255)
    full_name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(min_length=10, max_length=72)

    @field_validator("password")
    @classmethod
    def password_complexity(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            # bcrypt silently truncates beyond 72 bytes — we reject instead,
            # since silent truncation would let users think a longer
            # passphrase is providing security it isn't.
            raise ValueError("Password must not exceed 72 bytes")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: UserRole
    organization_id: uuid.UUID
    is_active: bool

    model_config = {"from_attributes": True}
