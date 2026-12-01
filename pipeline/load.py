"""Carga de los 6 CSV crudos tal como vienen.

No limpia, no deduplica, no convierte fechas ni interpreta listas: solo lee.
Los identificadores se leen como texto y todo se lee en UTF-8 aceptando BOM
(portafolio.csv trae BOM).
"""
from pathlib import Path

import pandas as pd

from pipeline.config import DATA_RAW, ID_COLUMNS, RAW_FILES


def load_raw(name: str, data_dir: Path = DATA_RAW) -> pd.DataFrame:
    """Lee un CSV crudo por su nombre lógico (p. ej. 'facturas')."""
    if name not in RAW_FILES:
        raise KeyError(f"Tabla desconocida: {name}. Opciones: {sorted(RAW_FILES)}")
    spec = RAW_FILES[name]
    path = Path(data_dir) / spec["file"]
    header = pd.read_csv(path, nrows=0, encoding="utf-8-sig").columns
    dtypes = {c: "string" for c in ID_COLUMNS if c in header}
    df = pd.read_csv(path, encoding="utf-8-sig", dtype=dtypes)
    missing = set(spec["columns"]) - set(df.columns)
    if missing:
        raise ValueError(f"{spec['file']}: faltan columnas {sorted(missing)}")
    return df


def load_all(data_dir: Path = DATA_RAW) -> dict[str, pd.DataFrame]:
    """Lee los 6 CSV crudos y los devuelve en un diccionario."""
    return {name: load_raw(name, data_dir) for name in RAW_FILES}
