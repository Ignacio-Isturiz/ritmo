"""Configuración validada desde variables de entorno (prefijo RITMO_)."""
import sys
from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ_PROYECTO = Path(__file__).resolve().parents[3]
# El chat reutiliza pipeline/ (en la raíz); aquí queda disponible antes de cualquier otro import.
if str(RAIZ_PROYECTO) not in sys.path:
    sys.path.append(str(RAIZ_PROYECTO))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="RITMO_", env_file=RAIZ_PROYECTO / ".env", extra="ignore", populate_by_name=True
    )

    outputs_dir: Path = RAIZ_PROYECTO / "outputs"
    cors_origins: list[str] = ["http://localhost:5173"]
    max_page_size: int = 100

    # Chat «Pregúntale a Ritmo»
    data_dir: Path = RAIZ_PROYECTO / "data"
    models_dir: Path = RAIZ_PROYECTO / "models"
    anthropic_api_key: SecretStr = Field(default=SecretStr(""), validation_alias="ANTHROPIC_API_KEY")
    chat_model: str = "claude-opus-5-5"
    # Chat de ayuda: «low» responde rápido y con menos tokens; el bucle se corta en pocas vueltas.
    chat_effort: str = "low"
    chat_max_tokens: int = 8000
    chat_max_vueltas: int = 6


@lru_cache
def get_settings() -> Settings:
    return Settings()
