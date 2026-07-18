"""
Centralized application configuration.
Loaded once as a singleton via get_settings().
All secrets/config MUST come from environment variables — never hardcode.
"""
from functools import lru_cache
from typing import List

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- App ---
    APP_NAME: str = "AI-CyberShield"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # --- Database ---
    DATABASE_URL: str

    # --- Redis ---
    # Optional for the current web app runtime. Keep configurable so Redis can
    # be added later for Celery/background jobs without changing code.
    REDIS_URL: str | None = None

    # --- JWT ---
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # --- Security ---
    BCRYPT_ROUNDS: int = 12
    CORS_ORIGINS: List[str] = ["http://localhost:3000"]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        if not self.is_production:
            return self

        if self.JWT_SECRET_KEY == "CHANGE_ME_IN_PRODUCTION":
            raise ValueError("JWT_SECRET_KEY must be replaced in production")

        localhost_origins = {
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        }
        if any(origin in localhost_origins for origin in self.CORS_ORIGINS):
            raise ValueError("CORS_ORIGINS must be set to real frontend origins in production")

        return self


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance — avoids re-parsing env on every call."""
    return Settings()
