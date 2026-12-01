"""Lectura de los CSV de outputs/ con caché por fecha de modificación.

Los CSV los genera el notebook (pipeline/). La API solo los lee: no recalcula nada.
"""
import csv
from pathlib import Path

from app.core.errors import DatosNoDisponibles

_cache: dict[Path, tuple[float, list[dict[str, str]]]] = {}


def leer(ruta: Path) -> list[dict[str, str]]:
    if not ruta.exists():
        raise DatosNoDisponibles(f"No existe {ruta.name}: ejecuta el notebook para generar outputs/.")
    mtime = ruta.stat().st_mtime
    guardado = _cache.get(ruta)
    if guardado and guardado[0] == mtime:
        return guardado[1]
    with ruta.open(encoding="utf-8-sig", newline="") as fh:
        filas = list(csv.DictReader(fh))
    _cache[ruta] = (mtime, filas)
    return filas


def num(valor: str | None) -> float | None:
    return None if valor in (None, "", "nan", "NaN") else float(valor)


def entero(valor: str | None) -> int | None:
    x = num(valor)
    return None if x is None else round(x)


def booleano(valor: str | None) -> bool:
    return str(valor).strip().lower() in ("true", "1", "sí", "si")
