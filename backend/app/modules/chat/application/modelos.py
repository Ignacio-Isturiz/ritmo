"""Modelo de mora y simulaciones de El Niño para el chat. Usa pipeline/ y outputs/: no duplica el análisis."""
import math

import pandas as pd
from pipeline import impact
from pipeline.models import delinquency as MORA
from pipeline.supuestos import SUPUESTOS

from app.modules.chat.infrastructure.datos import Fuentes

NOMBRES = {
    "n_vencidas_sin_pago": "facturas vencidas sin pagar",
    "tasa_mora_conocida": "proporción de facturas anteriores en mora (0 a 1)",
    "dias_retraso_ultimo_pago": "días de retraso del último pago (negativo = antes del vencimiento)",
    "intereses_mora_en_factura": "la factura trae intereses de mora (0 o 1)",
    "log_valor": "valor de la factura (escala logarítmica)",
    "cambio_valor": "valor de la factura frente a la mediana anterior (1 = igual)",
}


def riesgo_mora(f: Fuentes, hogar: str, cambios: dict[str, float] | None = None) -> dict:
    """Probabilidad del modelo final para la última factura del hogar, su explicación y un «¿qué pasa si?»."""
    cfg = f.config_mora
    cols = cfg["variables"]
    vf = f.variables_factura
    ultima = vf[vf["id_service"] == hogar].sort_values("date").tail(1)
    if ultima.empty:
        raise ValueError(f"El hogar {hogar} no existe o no tiene facturas.")
    modelo, n = MORA.modelo_final(vf, cfg)

    def evaluar(x: pd.DataFrame) -> dict:
        z = modelo[:-1].transform(x[cols])[0]
        aportes = modelo[-1].coef_[0] * z
        prob = float(modelo.predict_proba(x[cols])[0, 1])
        detalle = [{"variable": c, "significado": NOMBRES.get(c, c),
                    "valor": None if pd.isna(x[c].iloc[0]) else round(float(x[c].iloc[0]), 4),
                    "aporte_log_odds": round(float(a), 4)} for c, a in zip(cols, aportes, strict=True)]
        detalle.sort(key=lambda d: -abs(d["aporte_log_odds"]))
        return {"probabilidad": round(prob, 4), "sobre_umbral": bool(prob >= cfg["umbral"]), "variables": detalle}

    salida = {"hogar": hogar, "factura": ultima["bill_key"].iloc[0], "umbral": round(cfg["umbral"], 4),
              "actual": evaluar(ultima),
              "advertencia": f"Regresión logística entrenada con {n} facturas de 22 hogares. En la prueba fuera "
                             "de muestra su ventaja sobre una regla simple no es concluyente. Es orientativa."}
    if cambios:
        nuevo = ultima.copy()
        pedidos = dict(cambios)
        valor = pedidos.pop("valor_factura", None)
        desconocidas = set(pedidos) - set(cols)
        if desconocidas:
            raise ValueError(f"Variables que el modelo no usa: {sorted(desconocidas)}. Usa: {cols} o valor_factura.")
        if valor is not None:
            if valor <= 0:
                raise ValueError("valor_factura debe ser mayor que cero.")
            mediana = math.expm1(float(ultima["log_valor"].iloc[0])) / float(ultima["cambio_valor"].iloc[0])
            nuevo["log_valor"] = math.log1p(valor)
            nuevo["cambio_valor"] = valor / mediana
        for k, v in pedidos.items():
            nuevo[k] = v
        salida["hipotetico"] = evaluar(nuevo)
        salida["cambios"] = cambios
    return salida


def simular_nino(f: Fuentes, reduccion_base: float, cumplimiento: float, alza: float) -> dict:
    """Plan El Niño del notebook (NILM) con el recorte, el cumplimiento y el alza que se pidan."""
    t = f.tablas
    horas = SUPUESTOS["horas_punta"]
    cond = SUPUESTOS["ahorro_conducta_nino"]["escenarios"]["medio"]
    h = t["hogares"].set_index("id_service")
    ref = t["riesgo_alza"].drop_duplicates("id_service").set_index("id_service").reindex(h.index)
    base = impact.base_mensual(t["usos"]).reindex(h.index).fillna(0).clip(upper=h["kwh_mes"])
    ahorro = (base * reduccion_base + (h["kwh_mes"] - base) * cond) * cumplimiento
    sube_sin = h["kwh_mes"] * h["tarifa_kwh"] * alza
    sube_con = (h["kwh_mes"] - ahorro) * h["tarifa_kwh"] * (1 + alza) - h["kwh_mes"] * h["tarifa_kwh"]
    sin = ref["factura_ref"] + sube_sin > ref["mayor_pagada_a_tiempo"]
    con = ref["factura_ref"] + sube_con > ref["mayor_pagada_a_tiempo"]
    punta = t["usos"].groupby("categoria")["kwh_mes_punta"].sum()
    ahorro_punta = (punta.get("base", 0) * reduccion_base + (punta.sum() - punta.get("base", 0)) * cond) * cumplimiento
    kw = ahorro_punta / (30 * len(horas["escenarios"][horas["central"]]))
    return {
        "reduccion_base": reduccion_base, "ahorro_del_resto": cond, "cumplimiento": cumplimiento, "alza": alza,
        "ahorro_kwh_mes": round(float(ahorro.sum()), 1),
        "parte_ahorrada": round(float(ahorro.sum() / h["kwh_mes"].sum()), 4),
        "ahorro_pesos_mes": round(float((ahorro * h["tarifa_kwh"] * (1 + alza)).sum())),
        "mwh_ahorrados_al_ano": round(float(ahorro.sum() * 365 / 30 / 1000), 3),
        "kw_evitados_en_punta": round(float(kw), 3), "mw_evitados_en_punta": round(float(kw / 1000), 6),
        "hogares_en_riesgo_sin_plan": int(sin.sum()), "hogares_en_riesgo_con_plan": int(con.sum()),
        "en_riesgo_sin_plan": sorted(sin[sin].index), "en_riesgo_con_plan": sorted(con[con].index),
        "supuestos": "Solo los 22 hogares, sin extrapolar. El reparto por usos es una estimación (NILM). El alza "
                     "y los recortes son supuestos: no es una promesa.",
    }


def simular_mi_plan(f: Fuentes, hogar: str, cumplimiento: float, alza: float) -> dict:
    h = f.tablas["hogares"].set_index("id_service").loc[hogar]
    consumo = float(h["kwh_mes"])
    ahorro = float(h["ahorro_total_kwh_mes"]) * cumplimiento
    tarifa = float(h["tarifa_kwh"]) * (1 + alza)
    return {
        "cumplimiento": cumplimiento, "alza": alza, "kwh_mes_si_sigo_igual": round(consumo, 1),
        "kwh_mes_con_plan": round(consumo - ahorro, 1), "ahorro_kwh_mes": round(ahorro, 1),
        "energia_pesos_mes_si_sigo_igual": round(consumo * tarifa),
        "energia_pesos_mes_con_plan": round((consumo - ahorro) * tarifa), "ahorro_pesos_mes": round(ahorro * tarifa),
        "supuestos": "Solo energía activa, con la tarifa de tus recibos más el alza. Estimación, no promesa.",
    }
