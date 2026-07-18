"""
Import every model here so Alembic's autogenerate can discover them
via Base.metadata. Do not remove imports even if they look unused.
"""
from app.models.organization import Organization  # noqa: F401
from app.models.user import User, UserRole  # noqa: F401
from app.models.refresh_token import RefreshToken  # noqa: F401
