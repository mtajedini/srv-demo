"""Application configuration. Secrets come from the environment, never from code."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./srv.db"
    jwt_secret_key: str = ""
    access_token_expire_minutes: int = 60
    cors_origins: str = "http://localhost:5173"
    upload_dir: str = "./uploads"
    max_upload_mb: int = 5

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def validate_secret(self) -> None:
        # HS256 requires at least 32 bytes; fail fast on a weak or missing key.
        if len(self.jwt_secret_key.encode("utf-8")) < 32:
            raise ValueError(
                "JWT_SECRET_KEY is missing or shorter than 32 bytes. "
                "Set a strong secret in the environment."
            )


settings = Settings()
