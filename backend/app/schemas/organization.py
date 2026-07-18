"""
Request/response contracts for organization management.
"""
import uuid

from pydantic import BaseModel, Field


class OrganizationResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    is_active: bool

    model_config = {"from_attributes": True}


class OrganizationUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=255)
