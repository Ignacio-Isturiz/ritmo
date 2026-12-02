"""Bucle de conversación con Claude: pide herramientas, las ejecuta aquí y entrega eventos en vivo."""
import logging
from collections.abc import Iterator

import anthropic

from app.core.config import Settings
from app.modules.chat.application.herramientas import Caja
from app.modules.chat.application.instrucciones import sistema

log = logging.getLogger(__name__)
BETA_RESPALDO = "server-side-fallback-2026-07-01"


def _sin_intento_rechazado(contenido: list) -> list:
    """Si respondió el modelo de respaldo, quita razonamiento y llamadas previos al punto de cambio."""
    cortes = [i for i, b in enumerate(contenido) if b.type == "fallback"]
    if not cortes:
        return list(contenido)
    fuera = {"thinking", "redacted_thinking", "tool_use"}
    return [b for i, b in enumerate(contenido) if i >= cortes[-1] or b.type not in fuera]


def _error(texto: str) -> dict:
    return {"evento": "error", "mensaje": texto}


def conversar(cliente, caja: Caja, historial: list[dict], settings: Settings) -> Iterator[dict]:
    mensajes = list(historial)
    instrucciones = sistema(caja.rol, caja.base.esquema(), caja.hogar)
    try:
        for _ in range(settings.chat_max_vueltas):
            with cliente.beta.messages.stream(
                model=settings.chat_model,
                max_tokens=32000,
                system=instrucciones,
                tools=caja.definiciones(),
                messages=mensajes,
                output_config={"effort": settings.chat_effort},
                cache_control={"type": "ephemeral"},
                betas=[BETA_RESPALDO],
                fallbacks="default",
            ) as flujo:
                for e in flujo:
                    if e.type == "text":
                        yield {"evento": "texto", "delta": e.text}
                respuesta = flujo.get_final_message()

            if respuesta.stop_reason == "refusal":
                yield _error("No puedo responder esa solicitud.")
                return
            if respuesta.stop_reason == "max_tokens":
                yield _error("La respuesta quedó demasiado larga. Pide algo más acotado.")
                return
            contenido = _sin_intento_rechazado(respuesta.content)
            mensajes.append({"role": "assistant", "content": contenido})
            llamadas = [b for b in contenido if b.type == "tool_use"]
            if respuesta.stop_reason != "tool_use" or not llamadas:
                yield {"evento": "fin"}
                return
            resultados = []
            for b in llamadas:
                yield {"evento": "herramienta", "nombre": b.name}
                texto, bloques, fallo = caja.ejecutar(b.name, b.input)
                for bloque in bloques:
                    yield {"evento": "bloque", "bloque": bloque}
                resultados.append({"type": "tool_result", "tool_use_id": b.id, "content": texto, "is_error": fallo})
            mensajes.append({"role": "user", "content": resultados})
        yield _error("La pregunta necesitó demasiados pasos. Divídela en partes.")
    except anthropic.AuthenticationError:
        yield _error("La clave de la API no es válida. Revisa ANTHROPIC_API_KEY en el archivo .env.")
    except anthropic.RateLimitError:
        yield _error("La API está ocupada o llegó a su límite. Intenta en un momento.")
    except anthropic.APIConnectionError:
        yield _error("No hay conexión con la API.")
    except anthropic.APIStatusError as e:
        log.warning("Error de la API %s: %s", e.status_code, e.message)
        yield _error(f"La API devolvió un error ({e.status_code}).")
    except Exception:  # el flujo ya empezó: se informa sin exponer detalles internos
        log.exception("Fallo en el chat")
        yield _error("Algo falló al preparar la respuesta.")
