"""Contraseña compartida (HTTP Basic) para el despliegue público: protege la app y la API.

Es un middleware ASGI puro para no interferir con la respuesta en vivo del chat.
"""
import base64
import secrets

AVISO = 'Basic realm="Ritmo", charset="UTF-8"'


class AccesoConClave:
    def __init__(self, app, usuario: str, clave: str):
        self.app = app
        self._esperado = b"Basic " + base64.b64encode(f"{usuario}:{clave}".encode()) if usuario and clave else None

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            return await self.app(scope, receive, send)
        if self._esperado is None:  # sin credenciales no se publica nada
            return await _responder(send, 503, b"Falta configurar RITMO_ACCESO_USUARIO y RITMO_ACCESO_CLAVE.")
        recibido = dict(scope.get("headers", [])).get(b"authorization", b"")
        if not secrets.compare_digest(recibido, self._esperado):
            return await _responder(send, 401, "Escribe el usuario y la contraseña.".encode(),
                                    [(b"www-authenticate", AVISO.encode())])
        return await self.app(scope, receive, send)


async def _responder(send, estado: int, cuerpo: bytes, extra: list | None = None):
    cabeceras = [(b"content-type", b"text/plain; charset=utf-8"), (b"cache-control", b"no-store"), *(extra or [])]
    await send({"type": "http.response.start", "status": estado, "headers": cabeceras})
    await send({"type": "http.response.body", "body": cuerpo})
