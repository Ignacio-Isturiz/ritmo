"""Impacto y plan El Niño (sección 9).

Separa siempre:
- AHORRAR energía (kWh que dejan de consumirse): reducción de nevera y aparatos en espera
  (categoría base del NILM, estimada) y ahorro de conducta sobre el resto.
- MOVER consumo (los kWh no cambian, cambian de hora): desplazamiento fuera de punta.

La demanda en punta se calcula con la suma SIMULTÁNEA de los 22 hogares hora a hora,
no sumando los picos de cada hogar. Todo se reporta para estos 22 hogares; no se extrapola.
Todos los parámetros vienen de pipeline/supuestos.py (supuestos declarados con escenarios).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from pipeline import supuestos as S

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


def base_mensual(usos: pd.DataFrame) -> pd.Series:
    """kWh/mes (30 días) de nevera y aparatos en espera de cada hogar, según el NILM."""
    return usos[usos["categoria"] == "base"].set_index("id_service")["kwh_mes"]


def simular(m: pd.DataFrame, usos: pd.DataFrame, receta: pd.DataFrame, escenario: str, punta: list[int]) -> dict:
    adop = S.valor("adopcion", escenario)
    red = S.valor("reduccion_carga_permanente", escenario)
    mov = S.valor("desplazamiento_punta", escenario)
    cond = S.valor("ahorro_conducta_nino", escenario)
    destino = S.valor("destino_desplazamiento", escenario)
    dias = m.index.normalize().nunique()
    anual = 365 / dias

    con_mov = set(receta.loc[receta["codigo"].isin(PRODUCTOS_MOVER), "id_service"]) & set(m.columns)
    # Nivel de nevera y espera (kW) de cada hogar; en cada hora no puede superar lo consumido.
    nivel = base_mensual(usos).reindex(m.columns).fillna(0) / (24 * 30)
    base_h = m.clip(upper=nivel, axis=1)

    base = m.sum(axis=1)
    # 1) Reducir nevera y aparatos en espera, en todos los hogares (valor esperado con adopción)
    m_ef = m - base_h * red * adop
    # 2) Ahorro de conducta El Niño sobre el resto del consumo
    m_cond = m_ef - (m - base_h) * cond * adop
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
        "hogares_base": m.shape[1], "hogares_mover": len(con_mov),
        "ahorro_base_kwh_ano": float((tot["base"].sum() - tot["ef"].sum()) * anual),
        "ahorro_resto_kwh_ano": float((tot["ef"].sum() - tot["cond"].sum()) * anual),
        "movido_kwh_ano": float((m_cond - m_mov).clip(lower=0).sum().sum() * anual),
        "energia_cambia_al_mover_kwh": float(tot["cond"].sum() - tot["mov"].sum()),
        "kw_punta_base_media": dp["base"]["media_punta_kw"],
        "kw_evitados_ahorro_media": dp["base"]["media_punta_kw"] - dp["cond"]["media_punta_kw"],
        "kw_evitados_mover_media": dp["cond"]["media_punta_kw"] - dp["mov"]["media_punta_kw"],
        "kw_evitados_total_p95": dp["base"]["p95_punta_kw"] - dp["mov"]["p95_punta_kw"],
        "max_total_kw_antes": dp["base"]["max_total_kw"], "max_total_kw_despues": dp["mov"]["max_total_kw"],
        "hora_max_despues": dp["mov"]["hora_max_total"],
    }


def escenarios_impacto(m, usos, receta) -> pd.DataFrame:
    filas = []
    for p_nombre, horas in S.SUPUESTOS["horas_punta"]["escenarios"].items():
        for esc in ["bajo", "medio", "alto"]:
            filas.append(simular(m, usos, receta, esc, horas))
    t = pd.DataFrame(filas)
    t["ahorro_total_mwh_ano"] = (t["ahorro_base_kwh_ano"] + t["ahorro_resto_kwh_ano"]) / 1000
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


def plan_nino(v: pd.DataFrame, usos: pd.DataFrame, receta: pd.DataFrame,
              reduccion: str = S.ESCENARIO_REDUCCION_PLAN, escenario: str = S.ESCENARIO_CENTRAL) -> pd.DataFrame:
    """Plan por hogar SI lo cumple (sin factor de adopción). kWh y pesos al mes.

    `reduccion` es el escenario de recorte de nevera y espera; `escenario` fija alza, conducta y movimiento.
    """
    vv = v.set_index("id_service")
    alza = S.valor("alza_tarifa", escenario)
    red = S.valor("reduccion_carga_permanente", reduccion)
    cond = S.valor("ahorro_conducta_nino", escenario)
    mov = S.valor("desplazamiento_punta", escenario)
    base = base_mensual(usos)
    tiene = receta.groupby("id_service")["codigo"].apply(set)
    filas = []
    for h, r in vv.iterrows():
        prods = tiene.get(h, set())
        kwh_mes = r["kwh_dia"] * 30
        base_mes = min(float(base.get(h, 0.0)), kwh_mes)
        a_base = base_mes * red
        a_resto = (kwh_mes - base_mes) * cond
        ahorro = a_base + a_resto
        tarifa_nino = r["tarifa_kwh"] * (1 + alza)
        movible = r["kwh_punta_dia"] * 30 * mov if prods & PRODUCTOS_MOVER else 0.0
        filas.append({
            "id_service": h, "kwh_mes": kwh_mes, "base_kwh_mes": base_mes,
            "ahorro_base_kwh_mes": a_base, "ahorro_resto_kwh_mes": a_resto, "ahorro_total_kwh_mes": ahorro,
            "ahorro_pesos_mes": ahorro * tarifa_nino,
            "movible_fuera_punta_kwh_mes": movible, "ahorro_pesos_por_mover": 0.0,
            "alza_sin_plan_pesos_mes": kwh_mes * r["tarifa_kwh"] * alza,
            "alza_con_plan_pesos_mes": (kwh_mes - ahorro) * tarifa_nino - kwh_mes * r["tarifa_kwh"],
        })
    return pd.DataFrame(filas)


def riesgo_con_plan(plan: pd.DataFrame, riesgo: pd.DataFrame,
                    escenario: str = S.ESCENARIO_CENTRAL) -> pd.DataFrame:
    """Añade al plan quién queda en riesgo por el alza, sin plan y cumpliéndolo (regla de riesgo_alza)."""
    r = riesgo[riesgo["escenario_alza"] == escenario].set_index("id_service").reindex(plan["id_service"])
    ref, capacidad = r["factura_ref"].to_numpy(), r["mayor_pagada_a_tiempo"].to_numpy()
    out = plan.copy()
    out["factura_ref"], out["mayor_pagada_a_tiempo"] = ref, capacidad
    out["en_riesgo_sin_plan"] = ref + out["alza_sin_plan_pesos_mes"].to_numpy() > capacidad
    out["en_riesgo_con_plan"] = ref + out["alza_con_plan_pesos_mes"].to_numpy() > capacidad
    return out


def resumen_nino(v: pd.DataFrame, usos: pd.DataFrame, receta: pd.DataFrame,
                 riesgo: pd.DataFrame) -> pd.DataFrame:
    """Los hogares juntos si TODOS cumplen, para cada recorte de nevera y espera (10, 20 y 30 %)."""
    punta = usos.groupby("categoria")["kwh_mes_punta"].sum().reindex(
        ["base", "potentes", "motores", "noche", "sin_identificar"], fill_value=0.0)
    horas_mes = 30 * len(S.horas_punta())
    cond = S.valor("ahorro_conducta_nino")
    filas = []
    for esc in S.SUPUESTOS["reduccion_carga_permanente"]["escenarios"]:
        red = S.valor("reduccion_carga_permanente", esc)
        p = riesgo_con_plan(plan_nino(v, usos, receta, esc), riesgo)
        ahorro = p["ahorro_total_kwh_mes"].sum()
        ahorro_punta = punta["base"] * red + (punta.sum() - punta["base"]) * cond
        filas.append({
            "escenario_reduccion": esc, "central": esc == S.ESCENARIO_REDUCCION_PLAN,
            "reduccion_base": red, "ahorro_resto": cond, "alza": S.valor("alza_tarifa"),
            "kwh_mes": p["kwh_mes"].sum(), "ahorro_kwh_mes": ahorro,
            "parte_ahorrada": ahorro / p["kwh_mes"].sum(),
            "ahorro_pesos_mes": p["ahorro_pesos_mes"].sum(), "mwh_ano": ahorro * 365 / 30 / 1000,
            "gwh_ano": ahorro * 365 / 30 / 1e6,
            "kw_punta_base": punta.sum() / horas_mes, "kw_punta_evitados": ahorro_punta / horas_mes,
            "mw_punta_evitados": ahorro_punta / horas_mes / 1000,
            "max_parte_punta_movible": (punta["potentes"] + punta["motores"]) / punta.sum(),
            "hogares_en_riesgo_sin_plan": int(p["en_riesgo_sin_plan"].sum()),
            "hogares_en_riesgo_con_plan": int(p["en_riesgo_con_plan"].sum()),
            "lista_en_riesgo_con_plan": ", ".join(p.loc[p["en_riesgo_con_plan"], "id_service"]),
        })
    return pd.DataFrame(filas)
