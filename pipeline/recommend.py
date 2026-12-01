"""Receta (sección 9): hasta 3 productos del portafolio por hogar, con evidencia.

Solo los 6 productos de portafolio.csv. Puede no haber ninguno.
Cada regla exige evidencia medida (pistas NILM con confianza alta o media, señal de
autogeneración o probabilidad de mora). No se asignan precios ni ahorros por producto:
el impacto (impact.py) usa supuestos generales declarados en pipeline/supuestos.py.
"""
from __future__ import annotations

import pandas as pd

CONF_OK = {"alta", "media"}
ORDEN_CONF = {"alta": 0, "media": 1, "baja": 2}
MAX_PRODUCTOS = 3


def _conf(pistas_h: pd.DataFrame, pista: str) -> str | None:
    r = pistas_h[pistas_h["pista"] == pista]
    return None if r.empty else r["confianza"].iloc[0]


def _evid(pistas_h, pista):
    return pistas_h.loc[pistas_h["pista"] == pista, "evidencia"].iloc[0]


def reglas_hogar(h: str, pistas_h: pd.DataFrame, var_h: pd.Series, prob: float, umbral: float,
                 kwh_mediana: float) -> list[dict]:
    recs = []
    autogen = bool(var_h["senal_autogeneracion"])

    c = _conf(pistas_h, "carga_permanente")
    if c in CONF_OK:
        recs.append({"codigo": "EFICIENCIA", "confianza": c,
                     "evidencia": _evid(pistas_h, "carga_permanente") + ". Diagnóstico para ubicar qué queda encendido."})

    c = _conf(pistas_h, "componente_reactiva")
    if c in CONF_OK:
        recs.append({"codigo": "EPM_A_TU_PUERTA", "confianza": c,
                     "evidencia": _evid(pistas_h, "componente_reactiva")
                     + ". Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor)."})

    if autogen:
        cp = _conf(pistas_h, "uso_en_punta")
        recs.append({"codigo": "SOLAR_BATERIAS", "confianza": "alta" if cp in CONF_OK else "media",
                     "evidencia": _evid(pistas_h, "autogeneracion")
                     + (f"; y {_evid(pistas_h, 'uso_en_punta')}" if cp in CONF_OK else "")
                     + ". Ya tiene paneles: guardar lo que inyecta de día para la noche."})
    else:
        c = _conf(pistas_h, "consumo_diurno")
        if c in CONF_OK and var_h["kwh_dia"] >= kwh_mediana:
            recs.append({"codigo": "SOLAR", "confianza": "media" if c == "alta" else "baja",
                         "evidencia": _evid(pistas_h, "consumo_diurno")
                         + f" y {var_h['kwh_dia']:.1f} kWh/día (>= mediana {kwh_mediana:.1f}). "
                           "Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita)."})
        c = _conf(pistas_h, "uso_en_punta")
        if c in CONF_OK:
            recs.append({"codigo": "SOLAR_COMUNITARIA", "confianza": c,
                         "evidencia": _evid(pistas_h, "uso_en_punta")
                         + ". Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada."})

    if pd.notna(prob) and prob >= umbral:
        recs.append({"codigo": "PREPAGO", "confianza": "media" if prob >= 2 * umbral else "baja",
                     "evidencia": f"Probabilidad de mora del scoring final {prob:.0%} (umbral del modelo {umbral:.0%}). "
                                  "Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer."})

    recs = sorted(recs, key=lambda r: ORDEN_CONF.get(r["confianza"], 9))
    recs = [r for r in recs if r["confianza"] in ("alta", "media")][:MAX_PRODUCTOS]
    return [dict(r, id_service=h, prioridad=i + 1) for i, r in enumerate(recs)]


def receta(variables: pd.DataFrame, pistas: pd.DataFrame, prob_final: pd.Series, umbral: float,
           portafolio: pd.DataFrame) -> pd.DataFrame:
    v = variables.set_index("id_service")
    kwh_med = v["kwh_dia"].median()
    filas = []
    for h in v.index:
        filas += reglas_hogar(h, pistas[pistas["id_service"] == h], v.loc[h], prob_final.get(h), umbral, kwh_med)
    r = pd.DataFrame(filas, columns=["id_service", "prioridad", "codigo", "confianza", "evidencia"])
    validos = set(portafolio["codigo"])
    assert set(r["codigo"]) <= validos, "producto fuera del portafolio"
    return r.merge(portafolio[["codigo", "producto"]], on="codigo", how="left")


def resumen_receta(r: pd.DataFrame, hogares: list[str]) -> pd.DataFrame:
    t = r.groupby("id_service")["codigo"].apply(lambda s: ", ".join(s)).reindex(hogares).fillna("ninguno")
    return t.rename("productos").to_frame()
