"""Pruebas de carga: los 6 CSV se leen completos, con sus columnas y sin tocarse."""
import hashlib

import pytest

from pipeline.config import DATA_RAW, RAW_FILES
from pipeline.load import load_all, load_raw

pytestmark = pytest.mark.skipif(not DATA_RAW.exists(), reason="data/raw no disponible")


def _md5(path):
    return hashlib.md5(path.read_bytes()).hexdigest()


def _filas_csv(path):
    # Ninguno de los CSV tiene saltos de línea dentro de comillas.
    with open(path, encoding="utf-8-sig") as fh:
        return sum(1 for linea in fh if linea.strip()) - 1


def test_carga_los_seis_archivos_sin_modificarlos():
    antes = {n: _md5(DATA_RAW / s["file"]) for n, s in RAW_FILES.items()}
    dfs = load_all()
    despues = {n: _md5(DATA_RAW / s["file"]) for n, s in RAW_FILES.items()}
    assert set(dfs) == set(RAW_FILES) and len(dfs) == 6
    assert antes == despues


@pytest.mark.parametrize("nombre", list(RAW_FILES))
def test_columnas_y_filas_completas(nombre):
    df = load_raw(nombre)
    assert list(df.columns) == RAW_FILES[nombre]["columns"]
    assert len(df) == _filas_csv(DATA_RAW / RAW_FILES[nombre]["file"])


def test_portafolio_sin_bom_en_encabezado():
    assert load_raw("portafolio").columns[0] == "codigo"


def test_ids_como_texto():
    assert str(load_raw("cuentas")["id_service"].dtype) == "string"


def test_tabla_desconocida():
    with pytest.raises(KeyError):
        load_raw("no_existe")
