"""Formato único de errores: {"error": {"code": ..., "message": ...}} sin trazas internas."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class DatosNoDisponibles(Exception):
    """Faltan los archivos de outputs/ (hay que ejecutar el notebook)."""


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def registrar_manejadores(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = {404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return _error(exc.status_code, code, str(exc.detail))

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        campos = ", ".join(".".join(str(p) for p in e["loc"]) for e in exc.errors())
        return _error(422, "validation_error", f"Parámetros inválidos: {campos}")

    @app.exception_handler(DatosNoDisponibles)
    async def sin_datos(_: Request, exc: DatosNoDisponibles) -> JSONResponse:
        return _error(503, "data_unavailable", str(exc))
