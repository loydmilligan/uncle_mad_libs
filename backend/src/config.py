"""Application configuration."""
import os
from typing import List, Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""

    # Database
    DATABASE_URL: str = "postgresql://uncle_mad_libs_user:dev_password_change_in_production@localhost:5432/uncle_mad_libs"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    JWT_SECRET_KEY: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60

    # API Keys
    ANTHROPIC_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    DEEPGRAM_API_KEY: Optional[str] = None
    ELEVENLABS_API_KEY: Optional[str] = None
    RUNWAY_API_KEY: Optional[str] = None
    RUNWAY_WEBHOOK_SECRET: Optional[str] = None

    # OpenRouter Configuration
    OPENROUTER_API_KEY: Optional[str] = None
    OPENROUTER_STORY_MODEL: str = "anthropic/claude-3.5-sonnet"
    OPENROUTER_MADLIB_MODEL: str = "anthropic/claude-sonnet-4.5"

    # AWS S3
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: str = "uncle-mad-libs-media"

    # CloudFront
    CLOUDFRONT_DOMAIN: Optional[str] = None

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    CORS_ORIGIN_REGEX: Optional[str] = None  # Regex pattern for additional origins

    # Environment
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    # Notifications - ntfy
    NTFY_SERVER_URL: Optional[str] = None  # e.g., "https://ntfy.sh" or self-hosted URL
    NTFY_TOPIC: Optional[str] = None  # e.g., "uncle-mad-libs-notifications"
    NTFY_AUTH_TOKEN: Optional[str] = None  # Optional: Bearer token for authentication
    NTFY_USERNAME: Optional[str] = None  # Optional: Username for basic auth
    NTFY_PASSWORD: Optional[str] = None  # Optional: Password for basic auth

    # Notifications - Email (Gmail SMTP)
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: Optional[str] = None  # Gmail address
    SMTP_PASSWORD: Optional[str] = None  # Gmail app password
    SMTP_FROM_EMAIL: Optional[str] = None  # Email to send from (usually same as username)
    SMTP_FROM_NAME: str = "Uncle Mad Libs"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
