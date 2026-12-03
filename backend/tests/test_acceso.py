"""Contraseña del despliegue público: sin credenciales correctas no sale nada."""
from fastapi.testclient import TestClient

from app.core.acceso import AccesoConClave
from app.main import create_app


def cliente(usuario="prueba", clave="clave-de-prueba"):
    return TestClient(AccesoConClave(create_app(), usuario, clave))


def test_sin_contrasena_responde_401():
    for ruta in ("/api/v1/health", "/docs", "/openapi.json"):
        r = cliente().get(ruta)
        assert r.status_code == 401
        assert r.headers["www-authenticate"].startswith("Basic")


def test_contrasena_equivocada_responde_401():
    assert cliente().get("/api/v1/health", auth=("prueba", "otra")).status_code == 401


def test_contrasena_correcta_deja_pasar():
    assert cliente().get("/api/v1/health", auth=("prueba", "clave-de-prueba")).status_code == 200


def test_sin_configurar_no_publica_nada():
    assert cliente("", "").get("/api/v1/health", auth=("", "")).status_code == 503
