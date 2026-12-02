"""POST /chat: respuesta en vivo (Server-Sent Events). Las dependencias pesadas se importan al usarse."""
import json
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse, StreamingResponse

from app.core.config import Settings, get_settings
from app.modules.chat.api.schemas import PeticionChat

router = APIRouter(prefix="/chat", tags=["chat"])
SIN_CLAVE = {"", "123"}  # 123 es el valor de ejemplo del archivo .env


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def crear_cliente(settings: Annotated[Settings, Depends(get_settings)]):
    clave = settings.anthropic_api_key.get_secret_value().strip()
    if clave in SIN_CLAVE:
        return None
    import anthropic

    return anthropic.Anthropic(api_key=clave)


@router.post("", summary="Pregúntale a Ritmo: texto, gráficas, ilustraciones e informes en vivo")
def chat(
    peticion: PeticionChat,
    settings: Annotated[Settings, Depends(get_settings)],
    cliente: Annotated[object, Depends(crear_cliente)],
):
    if cliente is None:
        return _error(503, "chat_not_configured", "Falta la clave: pon ANTHROPIC_API_KEY en el archivo .env.")
    try:
        from app.modules.chat.application.conversacion import conversar
        from app.modules.chat.application.herramientas import Caja
        from app.modules.chat.infrastructure.datos import cargar, ids_hogares
    except ImportError:
        return _error(503, "chat_unavailable", "Faltan componentes del chat en este servidor.")

    fuentes = cargar(settings)
    if peticion.hogar and peticion.hogar not in ids_hogares(fuentes):
        return _error(404, "not_found", f"No existe el hogar {peticion.hogar}")
    caja = Caja(fuentes, peticion.rol, settings.outputs_dir, peticion.hogar)
    historial = [{"role": "user" if m.rol == "usuario" else "assistant", "content": m.texto}
                 for m in peticion.mensajes]

    def eventos():
        for e in conversar(cliente, caja, historial, settings):
            yield f"data: {json.dumps(e, ensure_ascii=False, default=str)}\n\n"

    return StreamingResponse(eventos(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
