"""
Application configuration loaded from environment variables.
Uses pydantic-settings for type-safe, validated config.
"""
from functools import lru_cache

from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env", case_sensitive=False)

    # Database
    database_url: str

    # JWT
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Email / SMTP
    smtp_host: str = "sandbox.smtp.mailtrap.io"
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    email_from: str = "noreply@tickethub.com"
    email_enabled: bool = True


@lru_cache()
def get_settings() -> Settings:
    """Return a cached Settings instance (singleton via lru_cache)."""
    return Settings()
