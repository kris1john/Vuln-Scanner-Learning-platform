from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///./scanner.db"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    scan_timeout: int = 30  # seconds per plugin
    max_concurrent_requests: int = 10
    allow_private_targets: bool = False

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
