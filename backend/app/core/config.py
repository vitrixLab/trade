"""Application configuration from environment variables."""

from pathlib import Path
from typing import List
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings

from app.market_data import DEFAULT_DIR


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "Trading Analysis Intelligence API"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # Security
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    GOOGLE_CLIENT_ID: str = ""
    BETA_INVITE_SHA256: str = Field(default="", pattern=r"^(?:[0-9a-f]{64})?$")
    LOCAL_TEST_ADMIN_PASSWORD: SecretStr | None = None
    AUTH_FRONTEND_ORIGIN: str = "http://localhost:3000"
    ALLOWED_HOSTS: List[str] = ["*"]
    CORS_ORIGINS: List[str] = ["http://localhost:3000"]

    # Database
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/trade"

    MARKET_DATA_DIR: Path = DEFAULT_DIR

    # Redis / Celery
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    # Server-to-server membership verification. Never reuse the JWT signing key.
    PAPER_GRANT_ORIGIN: str | None = None
    PAPER_GRANT_PROXY: str | None = None
    PAPER_GRANT_SECRET: SecretStr | None = None

    # AI Providers
    OPENAI_API_KEY: str | None = None
    ANTHROPIC_API_KEY: str | None = None
    AI_PROVIDER: str = "openai"  # openai | anthropic | openrouter
    AI_MODEL: str = "gpt-4o-mini"
    OPENROUTER_API_KEY: SecretStr | None = None
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENROUTER_SITE_URL: str | None = None
    OPENROUTER_APP_TITLE: str = "Trade Research API"
    OPENROUTER_TIMEOUT_SECONDS: float = Field(default=30.0, ge=1.0, le=120.0)
    OPENROUTER_MAX_TOKENS: int = Field(default=1024, ge=16, le=8192)
    OPENROUTER_MAX_RETRIES: int = Field(default=1, ge=0, le=3)
    OPENROUTER_MAX_INPUT_CHARS: int = Field(default=120000, ge=1000, le=500000)

    # C++ Engine bridge
    CPP_ENGINE_PATH: str = str(Path(__file__).resolve().parents[3] / "build" / "mnq-robot")
    CPP_ENGINE_ENABLED: bool = False

    @model_validator(mode="after")
    def validate_production(self):
        if self.GOOGLE_CLIENT_ID or self.BETA_INVITE_SHA256:
            url = urlsplit(self.AUTH_FRONTEND_ORIGIN)
            local = self.ENVIRONMENT != "production" and url.hostname in {"localhost", "127.0.0.1", "::1"}
            if (not url.hostname or url.username or url.password or url.path or url.query or url.fragment
                    or (url.scheme != "https" and not (local and url.scheme == "http"))):
                raise ValueError("Set AUTH_FRONTEND_ORIGIN to the exact HTTPS frontend origin or local development origin")
        if self.ENVIRONMENT == "production":
            if self.DEBUG:
                raise ValueError("Production requires DEBUG=false")
            if len(self.SECRET_KEY) < 32 or self.SECRET_KEY == "replace-with-a-long-random-string":
                raise ValueError("Set a private SECRET_KEY of at least 32 characters in production")
        return self

    @model_validator(mode="after")
    def validate_ai_endpoints(self):
        url = urlsplit(self.OPENROUTER_BASE_URL)
        if (url.scheme != "https" or not url.hostname or url.username or url.password
                or url.query or url.fragment):
            raise ValueError(
                "Set OPENROUTER_BASE_URL to an HTTPS URL without credentials, query or fragment"
            )
        if self.OPENROUTER_SITE_URL:
            site = urlsplit(self.OPENROUTER_SITE_URL)
            local = self.ENVIRONMENT != "production" and site.hostname in {"localhost", "127.0.0.1", "::1"}
            if (not site.hostname or site.username or site.password or site.path not in ("", "/")
                    or site.query or site.fragment
                    or (site.scheme != "https" and not (local and site.scheme == "http"))):
                raise ValueError("Set OPENROUTER_SITE_URL to a bare HTTPS origin or remove it")
        return self

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
