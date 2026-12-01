"""Split temporal (sección 6).

Bloques por FECHA DE EMISIÓN (el momento en que se predice):
- train: emitidas antes de VAL_INICIO y con etiqueta conocida antes de VAL_INICIO
- val:   emitidas entre VAL_INICIO y TEST_INICIO
- test:  emitidas desde TEST_INICIO
Las facturas emitidas antes de un bloque cuya etiqueta se conoce DESPUÉS de que empieza
ese bloque quedan en un "hueco" (no se entrenan para ese bloque): así nunca se entrena con
una etiqueta que todavía no se conocía.

Las fechas se fijaron mirando solo el número de facturas etiquetadas por mes (no resultados
de ningún modelo), buscando ~3 meses de validación y ~4 de prueba.
"""
from __future__ import annotations

import pandas as pd

VAL_INICIO = pd.Timestamp("2026-01-01")
TEST_INICIO = pd.Timestamp("2026-04-01")


def asignar_bloques(vf: pd.DataFrame, val_inicio=VAL_INICIO, test_inicio=TEST_INICIO) -> pd.DataFrame:
    d = vf.copy()
    et = d["mora"].notna()
    d["bloque"] = "sin_etiqueta"
    d.loc[et & (d["date"] < val_inicio) & (d["fecha_etiqueta"] < val_inicio), "bloque"] = "train"
    d.loc[et & (d["date"] < val_inicio) & (d["fecha_etiqueta"] >= val_inicio), "bloque"] = "hueco_train_val"
    d.loc[et & (d["date"] >= val_inicio) & (d["date"] < test_inicio), "bloque"] = "val"
    d.loc[et & (d["date"] >= test_inicio), "bloque"] = "test"
    return d


def entrenamiento_para(d: pd.DataFrame, bloque: str, val_inicio=VAL_INICIO, test_inicio=TEST_INICIO) -> pd.DataFrame:
    """Filas con etiqueta conocida ANTES de que empiece `bloque` (para entrenar el modelo que lo predice)."""
    inicio = {"val": val_inicio, "test": test_inicio}[bloque]
    return d[d["mora"].notna() & (d["date"] < inicio) & (d["fecha_etiqueta"] < inicio)]


def resumen(d: pd.DataFrame) -> pd.DataFrame:
    filas = []
    partes = {
        "train": d[d["bloque"] == "train"],
        "hueco_train_val": d[d["bloque"] == "hueco_train_val"],
        "val": d[d["bloque"] == "val"],
        "test": d[d["bloque"] == "test"],
        "entrenamiento para test (train + val conocidas)": entrenamiento_para(d, "test"),
        "sin_etiqueta": d[d["bloque"] == "sin_etiqueta"],
    }
    for nombre, p in partes.items():
        filas.append({"parte": nombre, "filas": len(p), "hogares": p["id_service"].nunique(),
                      "moras": int(p["mora"].sum()) if p["mora"].notna().any() else 0,
                      "tasa_mora": round(float(p["mora"].mean()), 3) if p["mora"].notna().any() else None,
                      "moras_sin_H15": int(p.loc[p["id_service"] != "H15", "mora"].sum()) if p["mora"].notna().any() else 0,
                      "emision_desde": p["date"].min(), "emision_hasta": p["date"].max(),
                      "etiqueta_conocida_hasta": p["fecha_etiqueta"].max()})
    return pd.DataFrame(filas)
