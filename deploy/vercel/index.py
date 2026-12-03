"""Entrada en Vercel: una sola función sirve la API y la app compilada, todo tras contraseña."""
import os
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
os.environ.setdefault("RITMO_OUTPUTS_DIR", str(RAIZ / "outputs"))
os.environ.setdefault("RITMO_DATA_DIR", str(RAIZ / "data"))
os.environ.setdefault("RITMO_MODELS_DIR", str(RAIZ / "models"))

from fastapi import HTTPException  # noqa: E402
from fastapi.responses import FileResponse  # noqa: E402

from app.core.acceso import AccesoConClave  # noqa: E402
from app.main import create_app  # noqa: E402

WEB = (RAIZ / "web").resolve()
CABECERAS = {"X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff",
             "Referrer-Policy": "same-origin"}

app = create_app()


@app.get("/{ruta:path}", include_in_schema=False)
def web(ruta: str):
    if ruta == "api" or ruta.startswith("api/"):
        raise HTTPException(404)
    archivo = (WEB / ruta).resolve()
    if not (archivo.is_relative_to(WEB) and archivo.is_file()):
        archivo = WEB / "index.html"  # rutas de React Router
    # "private": ninguna caché compartida guarda contenido protegido
    cache = "private, max-age=31536000, immutable" if ruta.startswith("assets/") else "private, no-cache"
    return FileResponse(archivo, headers={**CABECERAS, "Cache-Control": cache})


app.add_middleware(AccesoConClave, usuario=os.environ.get("RITMO_ACCESO_USUARIO", ""),
                   clave=os.environ.get("RITMO_ACCESO_CLAVE", ""))
