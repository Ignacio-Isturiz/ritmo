"""Configuración validada desde variables de entorno (prefijo RITMO_)."""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ_PROYECTO = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RITMO_", env_file=".env", extra="ignore")

    outputs_dir: Path = RAIZ_PROYECTO / "outputs"
    cors_origins: list[str] = ["http://localhost:5173"]
    max_page_size: int = 100


@lru_cache
def get_settings() -> Settings:
    return Settings()
