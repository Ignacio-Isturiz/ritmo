"""NILM (sección 5): pistas de uso con confianza, NO identificación de aparatos.

Con lecturas horarias no se pueden separar aparatos: un aparato de 10 minutos queda
mezclado con todo lo demás de esa hora. Por eso solo se emiten *pistas de patrón*.

Regla única de confianza para todas las pistas comparables:
1. Condición: el hogar está en el tercio superior de los 22 en la métrica, en toda la ventana.
   Si no se cumple -> "sin evidencia".
2. Consistencia: fracción de meses en que el hogar también está en el tercio superior.
   >= 0.75 -> "alta"; >= 0.50 -> "media"; si no -> "baja".
La pista de eventos de potencia usa una regla propia (fracción de días), explicada abajo.
Ojo: el tercio superior es RELATIVO a estos 22 hogares, no un estándar absoluto.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from pipeline import supuestos
from pipeline.features import consumo_permanente_gmm

HORAS_DIURNAS = range(9, 17)
NO_EVALUABLE_AUTOGEN = {"carga_permanente", "consumo_diurno"}


def _confianza(cumple: bool, consistencia: float) -> str:
    if not cumple:
        return "sin evidencia"
    if consistencia >= 0.75:
        return "alta"
    if consistencia >= 0.50:
        return "media"
    return "baja"


def metricas_mensuales(consumos: pd.DataFrame, ini, fin, punta: list[int]) -> pd.DataFrame:
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]].copy()
    c["hora"] = c["date"].dt.hour
    c["mes"] = c["date"].dt.to_period("M")
    c["dia"] = c["date"].dt.normalize()
    tot = c.groupby(["id_service", "mes"])["cons"].sum()
    dias = c.groupby(["id_service", "mes", "dia"])["cons"].agg(["sum", "min", "count"])
    dias = dias[dias["count"] == 24]
    # Misma definición que en la ventana completa: GMM por hogar y mes (madrugada si hay autogeneración).
    perm = {}
    for (h, mes), d in c.groupby(["id_service", "mes"]):
        if d["cons"].notna().sum() >= 24 * 7:
            perm[(h, mes)] = consumo_permanente_gmm(d["cons"])["consumo_permanente_kw"]
    perm = pd.Series(perm)
    perm.index.names = ["id_service", "mes"]
    m = pd.DataFrame({
        "carga_permanente": (perm * 24 / dias.groupby(["id_service", "mes"])["sum"].mean()).clip(upper=1),
        "uso_en_punta": c[c["hora"].isin(punta)].groupby(["id_service", "mes"])["cons"].sum() / tot,
        "componente_reactiva": c.groupby(["id_service", "mes"])["reactive_in"].sum() / tot,
        "consumo_diurno": c[c["hora"].isin(HORAS_DIURNAS)].groupby(["id_service", "mes"])["cons"].sum() / tot,
    })
    return m


def eventos_potencia(consumos: pd.DataFrame, ini, fin) -> pd.DataFrame:
    """Horas con consumo >= 3 veces la mediana horaria del hogar y >= 0,6 kWh.
    Para cada hogar se busca la hora del día donde más se repiten (fracción de días)."""
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]].copy()
    med = c.groupby("id_service")["cons"].transform("median")
    c["evento"] = (c["cons"] >= 3 * med) & (c["cons"] >= 0.6)
    ndias = c.groupby("id_service")["date"].apply(lambda s: s.dt.normalize().nunique())
    por_hora = c[c["evento"]].groupby(["id_service", c["date"].dt.hour]).size().unstack(fill_value=0)
    por_hora = por_hora.reindex(ndias.index, fill_value=0)
    frac = por_hora.div(ndias, axis=0)
    return pd.DataFrame({"hora_mas_frecuente": frac.idxmax(axis=1), "frac_dias": frac.max(axis=1),
                         "dias_con_evento": c[c["evento"]].groupby("id_service")["date"]
                         .apply(lambda s: s.dt.normalize().nunique()).reindex(ndias.index, fill_value=0)})


def pistas(variables: pd.DataFrame, consumos: pd.DataFrame, punta: list[int] | None = None) -> pd.DataFrame:
    punta = supuestos.horas_punta() if punta is None else punta
    ini, fin = variables.attrs.get("ventana_ini"), variables.attrs.get("ventana_fin")
    v = variables.set_index("id_service")
    mens = metricas_mensuales(consumos, ini, fin, punta)
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]]
    diurno_total = (c[c["date"].dt.hour.isin(HORAS_DIURNAS)].groupby("id_service")["cons"].sum()
                    / c.groupby("id_service")["cons"].sum())
    total = {
        "carga_permanente": v["frac_permanente"],
        "uso_en_punta": v["frac_punta"],
        "componente_reactiva": v["ratio_reactiva"],
        "consumo_diurno": diurno_total,
    }
    texto = {
        "carga_permanente": "Consumo permanente: {:.0%} del consumo diario",
        "uso_en_punta": "Consumo en horas punta: {:.0%} del consumo diario",
        "componente_reactiva": "Componente reactiva (inductiva): {:.2f} kVArh por kWh",
        "consumo_diurno": "Consumo diurno (9-17 h): {:.0%} del consumo diario",
    }
    autogen = v["senal_autogeneracion"].astype(bool)
    filas = []
    for pista, serie in total.items():
        corte = serie[~autogen].quantile(2 / 3) if pista in NO_EVALUABLE_AUTOGEN else serie.quantile(2 / 3)
        mm = mens[pista].unstack()
        top_mes = mm.ge(mm.quantile(2 / 3))   # tercio superior de cada mes
        for h in v.index:
            if pista in NO_EVALUABLE_AUTOGEN and autogen[h]:
                filas.append({"id_service": h, "pista": pista, "valor": serie[h], "umbral": corte,
                              "consistencia": np.nan, "confianza": "no evaluable",
                              "evidencia": "La autogeneración tapa el consumo real de día: no se puede medir"})
                continue
            cumple = bool(serie[h] >= corte)
            cons = float(top_mes.loc[h].mean())
            filas.append({"id_service": h, "pista": pista, "valor": serie[h], "umbral": corte,
                          "consistencia": cons, "confianza": _confianza(cumple, cons),
                          "evidencia": texto[pista].format(serie[h])
                          + f" (tercio superior desde {corte:.2f}); en el tercio superior {cons:.0%} de los meses"})

    ev = eventos_potencia(consumos, ini, fin)
    for h, r in ev.iterrows():
        f = r["frac_dias"]
        conf = "alta" if f >= 0.30 else "media" if f >= 0.15 else "baja" if f >= 0.05 else "sin evidencia"
        filas.append({"id_service": h, "pista": "eventos_alta_potencia", "valor": f, "umbral": 0.05,
                      "consistencia": f, "confianza": conf,
                      "evidencia": f"Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las {int(r['hora_mas_frecuente'])} h "
                                   f"en {f:.0%} de los días ({int(r['dias_con_evento'])} días con algún evento)"})
    for h in v.index:
        if autogen[h]:
            filas.append({"id_service": h, "pista": "autogeneracion", "valor": v.loc[h, "inyeccion_kwh_dia"],
                          "umbral": 0, "consistencia": 1.0, "confianza": "alta",
                          "evidencia": f"Inyecta {v.loc[h, 'inyeccion_kwh_dia']:.2f} kWh/día a la red, solo de día"})
        if v.loc[h, "dias_caida_consumo"] > 0:
            filas.append({"id_service": h, "pista": "caida_consumo", "valor": v.loc[h, "dias_caida_consumo"],
                          "umbral": 3, "consistencia": np.nan, "confianza": "sin interpretación",
                          "evidencia": f"{int(v.loc[h, 'dias_caida_consumo'])} días con consumo < 25% de su mediana; causa desconocida"})
    return pd.DataFrame(filas)


def resumen_pistas(p: pd.DataFrame) -> pd.DataFrame:
    return p.pivot_table(index="id_service", columns="pista", values="confianza", aggfunc="first")
