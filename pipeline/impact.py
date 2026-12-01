"""Impacto y plan El Niño (sección 9).

Separa siempre:
- AHORRAR energía (kWh que dejan de consumirse): eficiencia sobre la carga permanente y
  ahorro de conducta durante El Niño.
- MOVER consumo (los kWh no cambian, cambian de hora): desplazamiento fuera de punta.

La demanda en punta se calcula con la suma SIMULTÁNEA de los 22 hogares hora a hora,
no sumando los picos de cada hogar. Todo se reporta para estos 22 hogares; no se extrapola.
Todos los parámetros vienen de pipeline/supuestos.py (supuestos declarados con escenarios).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from pipeline import supuestos as S

PRODUCTOS_AHORRO = {"EFICIENCIA"}
PRODUCTOS_MOVER = {"SOLAR_COMUNITARIA", "SOLAR_BATERIAS"}


def matriz_horaria(consumos: pd.DataFrame, ini, fin) -> pd.DataFrame:
    """Hora x hogar, solo horas en que los 22 hogares tienen dato válido."""
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin)]
    m = c.pivot_table(index="date", columns="id_service", values="cons", aggfunc="first")
    return m.dropna()


def demanda_punta(agregado: pd.Series, punta: list[int]) -> dict:
    p = agregado[agregado.index.hour.isin(punta)]
    return {"media_punta_kw": float(p.mean()), "p95_punta_kw": float(p.quantile(0.95)),
            "max_total_kw": float(agregado.max()), "hora_max_total": int(agregado.idxmax().hour)}


def simular(m: pd.DataFrame, v: pd.DataFrame, receta: pd.DataFrame, escenario: str, punta: list[int]) -> dict:
    vv = v.set_index("id_service")
    adop = S.valor("adopcion", escenario)
    red = S.valor("reduccion_carga_permanente", escenario)
    mov = S.valor("desplazamiento_punta", escenario)
    cond = S.valor("ahorro_conducta_nino", escenario)
    destino = S.valor("destino_desplazamiento", escenario)
    dias = m.index.normalize().nunique()
    anual = 365 / dias

    con_ef = set(receta.loc[receta["codigo"].isin(PRODUCTOS_AHORRO), "id_service"]) & set(m.columns)
    con_mov = set(receta.loc[receta["codigo"].isin(PRODUCTOS_MOVER), "id_service"]) & set(m.columns)
    # Carga permanente para AHORRO: límite inferior (mínimo diario), para no exagerar.
    perm = vv["minimo_diario_kw"].reindex(m.columns).fillna(0)

    base = m.sum(axis=1)
    # 1) Ahorro por eficiencia: reducción constante en todas las horas (valor esperado con adopción)
    d_ef = pd.Series(0.0, index=m.columns)
    d_ef[list(con_ef)] = perm[list(con_ef)] * red * adop
    m_ef = m - d_ef
    # 2) Ahorro de conducta El Niño: sobre el consumo no permanente de todos los hogares
    no_perm = (m - perm).clip(lower=0)
    m_cond = m_ef - no_perm * cond * adop
    # 3) Mover: sale de punta y entra en las horas destino del mismo día (energía igual)
    es_punta = m.index.hour.isin(punta)
    es_dest = m.index.hour.isin(destino)
    m_mov = m_cond.copy()
    if con_mov:
        cols = list(con_mov)
        sale = m_cond.loc[es_punta, cols] * mov * adop
        m_mov.loc[es_punta, cols] -= sale
        por_dia = sale.groupby(sale.index.normalize()).sum()
        n_dest = pd.Series(1, index=m.index[es_dest]).groupby(m.index[es_dest].normalize()).sum()
        entra = (por_dia.div(n_dest, axis=0)).reindex(m.index[es_dest].normalize())
        entra.index = m.index[es_dest]
        m_mov.loc[es_dest, cols] += entra.fillna(0)

    tot = {k: x.sum(axis=1) for k, x in {"base": m, "ef": m_ef, "cond": m_cond, "mov": m_mov}.items()}
    dp = {k: demanda_punta(s, punta) for k, s in tot.items()}
    return {
        "escenario": escenario, "punta": f"{punta[0]}-{punta[-1] + 1} h",
        "hogares_eficiencia": len(con_ef), "hogares_mover": len(con_mov),
        "ahorro_eficiencia_kwh_ano": float((tot["base"].sum() - tot["ef"].sum()) * anual),
        "ahorro_conducta_kwh_ano": float((tot["ef"].sum() - tot["cond"].sum()) * anual),
        "movido_kwh_ano": float((m_cond - m_mov).clip(lower=0).sum().sum() * anual),
        "energia_cambia_al_mover_kwh": float(tot["cond"].sum() - tot["mov"].sum()),
        "kw_punta_base_media": dp["base"]["media_punta_kw"],
        "kw_evitados_ahorro_media": dp["base"]["media_punta_kw"] - dp["cond"]["media_punta_kw"],
        "kw_evitados_mover_media": dp["cond"]["media_punta_kw"] - dp["mov"]["media_punta_kw"],
        "kw_evitados_total_p95": dp["base"]["p95_punta_kw"] - dp["mov"]["p95_punta_kw"],
        "max_total_kw_antes": dp["base"]["max_total_kw"], "max_total_kw_despues": dp["mov"]["max_total_kw"],
        "hora_max_despues": dp["mov"]["hora_max_total"],
    }


def escenarios_impacto(m, v, receta) -> pd.DataFrame:
    filas = []
    for p_nombre, horas in S.SUPUESTOS["horas_punta"]["escenarios"].items():
        for esc in ["bajo", "medio", "alto"]:
            filas.append(simular(m, v, receta, esc, horas))
    t = pd.DataFrame(filas)
    t["ahorro_total_mwh_ano"] = (t["ahorro_eficiencia_kwh_ano"] + t["ahorro_conducta_kwh_ano"]) / 1000
    t["gwh_ahorrados_ano"] = t["ahorro_total_mwh_ano"] / 1000
    t["mw_evitados_punta_media"] = (t["kw_evitados_ahorro_media"] + t["kw_evitados_mover_media"]) / 1000
    return t


def riesgo_alza(v: pd.DataFrame, facturas: pd.DataFrame, prob_final: pd.Series, umbral: float) -> pd.DataFrame:
    """En riesgo POR EL ALZA si la factura con el alza supera la mayor factura que el hogar ya
    pagó a tiempo (capacidad de pago demostrada). 'Riesgo agravado' si además su probabilidad
    de mora está sobre el umbral del modelo. La probabilidad sola no cuenta como riesgo por alza
    (ya existía sin el alza)."""
    vv = v.set_index("id_service")
    f = facturas[facturas["payment_value"] > 0].sort_values("date")
    ref = f.groupby("id_service")["payment_value"].apply(lambda s: s.tail(3).median())
    capacidad = facturas[facturas["mora"] == 0].groupby("id_service")["payment_value"].max()
    kwh_mes = vv["kwh_dia"] * 30
    filas = []
    for esc, alza in S.SUPUESTOS["alza_tarifa"]["escenarios"].items():
        aumento = kwh_mes * vv["tarifa_kwh"] * alza
        proy = ref + aumento
        supera = proy > capacidad.reindex(vv.index)
        alto = prob_final.reindex(vv.index) >= umbral
        for h in vv.index:
            filas.append({"id_service": h, "escenario_alza": esc, "alza": alza,
                          "factura_ref": ref.get(h), "aumento_mes": aumento[h], "factura_proyectada": proy.get(h),
                          "mayor_pagada_a_tiempo": capacidad.get(h), "supera_capacidad": bool(supera[h]),
                          "prob_mora_alta": bool(alto[h]), "en_riesgo": bool(supera[h]),
                          "riesgo_agravado": bool(supera[h] and alto[h])})
    return pd.DataFrame(filas)


def resumen_riesgo(ra: pd.DataFrame) -> pd.DataFrame:
    t = ra.groupby(["escenario_alza", "alza"])[["en_riesgo", "riesgo_agravado", "prob_mora_alta"]].sum().reset_index()
    t["hogares"] = ra["id_service"].nunique()
    t["en_riesgo_lista"] = ra[ra["en_riesgo"]].groupby("escenario_alza")["id_service"].apply(", ".join).reindex(
        t["escenario_alza"]).fillna("").to_numpy()
    return t.sort_values("alza")


def plan_nino(v: pd.DataFrame, receta: pd.DataFrame, escenario: str = S.ESCENARIO_CENTRAL,
              punta: list[int] | None = None) -> pd.DataFrame:
    """Plan por hogar SI lo adopta (sin factor de adopción). kWh y pesos al mes."""
    vv = v.set_index("id_service")
    alza = S.valor("alza_tarifa", escenario)
    red = S.valor("reduccion_carga_permanente", escenario)
    cond = S.valor("ahorro_conducta_nino", escenario)
    mov = S.valor("desplazamiento_punta", escenario)
    tiene = receta.groupby("id_service")["codigo"].apply(set)
    filas = []
    for h, r in vv.iterrows():
        prods = tiene.get(h, set())
        kwh_mes = r["kwh_dia"] * 30
        perm_mes = r["minimo_diario_kw"] * 24 * 30
        ef = perm_mes * red if prods & PRODUCTOS_AHORRO else 0.0
        co = max(kwh_mes - perm_mes, 0) * cond
        ahorro = ef + co
        tarifa_nino = r["tarifa_kwh"] * (1 + alza)
        movible = r["kwh_punta_dia"] * 30 * mov if prods & PRODUCTOS_MOVER else 0.0
        filas.append({
            "id_service": h, "kwh_mes": kwh_mes,
            "ahorro_eficiencia_kwh_mes": ef, "ahorro_conducta_kwh_mes": co, "ahorro_total_kwh_mes": ahorro,
            "ahorro_pesos_mes": ahorro * tarifa_nino,
            "movible_fuera_punta_kwh_mes": movible, "ahorro_pesos_por_mover": 0.0,
            "alza_sin_plan_pesos_mes": kwh_mes * r["tarifa_kwh"] * alza,
            "alza_con_plan_pesos_mes": (kwh_mes - ahorro) * tarifa_nino - kwh_mes * r["tarifa_kwh"],
        })
    return pd.DataFrame(filas)
