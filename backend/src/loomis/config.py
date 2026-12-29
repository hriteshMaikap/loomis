"""Settings, read once from environment variables or the .env file."""

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL, make_url
from sqlalchemy.exc import ArgumentError


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="LOOMIS_", env_file=".env", extra="ignore"
    )

    # SecretStr keeps the password out of logs and error messages.
    database_url: SecretStr
    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)

    @field_validator("database_url")
    @classmethod
    def must_be_a_postgresql_address(cls, value: SecretStr) -> SecretStr:
        expected = "must look like postgresql://user:password@host:5432/name"
        try:
            url = make_url(value.get_secret_value())
        except (ArgumentError, ValueError):
            raise ValueError(expected) from None
        if url.get_backend_name() != "postgresql" or not url.database:
            raise ValueError(expected)
        return value

    def sqlalchemy_url(self) -> URL:
        """The database address, always using the psycopg 3 driver.

        Hosts hand out plain postgresql:// addresses, which don't name a driver.
        """
        url = make_url(self.database_url.get_secret_value())
        return url.set(drivername="postgresql+psycopg")
