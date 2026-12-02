"""API de Ritmo: resultados del análisis (outputs/) y chat sobre los datos, para el frontend."""
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.errors import registrar_manejadores
from app.modules.chat.api.router import router as chat_router
from app.modules.hogares.api.router import router as hogares_router
from app.modules.impacto.api.router import router as impacto_router


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="Ritmo API", version="0.1.0")
    app.add_middleware(
        CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["GET", "POST"], allow_headers=["*"]
    )
    registrar_manejadores(app)

    v1 = APIRouter(prefix="/api/v1")

    @v1.get("/health", tags=["sistema"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    v1.include_router(hogares_router)
    v1.include_router(impacto_router)
    v1.include_router(chat_router)
    app.include_router(v1)
    return app


app = create_app()
