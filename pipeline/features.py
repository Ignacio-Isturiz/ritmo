"""Variables (sección 4).

Dos niveles:
- Por hogar (22 filas): perfil de consumo en una VENTANA COMÚN a todos los hogares,
  para que sean comparables. Se usan en perfiles, NILM, ICE y receta.
- Por factura (una fila por factura): lo conocido el día de emisión, construido solo
  con `etl.historial_conocido` (sin fugas). Se usan en el modelo de mora.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.mixture import GaussianMixture

from pipeline import supuestos
from pipeline.config import SEED
from pipeline.etl import historial_conocido

BLOQUES = {"madrugada": range(0, 6), "manana": range(6, 12), "tarde": range(12, 18), "noche": range(18, 24)}


# ------------------------------------------------------------------ ventana común
def ventana_comun(consumos: pd.DataFrame) -> tuple[pd.Timestamp, pd.Timestamp]:
    """Desde el primer día completo en que TODOS miden hasta el último día completo común."""
    validas = consumos[~consumos["sin_dato"]]
    ini = validas.groupby("id_service")["date"].min().max().normalize() + pd.Timedelta(days=1)
    fin = validas.groupby("id_service")["date"].max().min().normalize()  # exclusivo: último día incompleto fuera
    return ini, fin


def dias_completos(consumos: pd.DataFrame, ini=None, fin=None) -> pd.DataFrame:
    """kWh por hogar y día, solo días con 24 horas válidas dentro de la ventana."""
    c = consumos if ini is None else consumos[(consumos["date"] >= ini) & (consumos["date"] < fin)]
    d = (c.assign(dia=c["date"].dt.normalize())
         .groupby(["id_service", "dia"])
         .agg(kwh=("cons", "sum"), horas=("cons", "count"), minimo=("cons", "min"),
              inyeccion=("injec", "sum"), reactiva=("reactive_in", "sum"))
         .reset_index())
    return d[d["horas"] == 24].drop(columns="horas")


# ----------------------------------------------------- consumo permanente (ML no supervisado)
PESO_MIN_BASE = 0.15  # una componente con menos del 15 % de las horas no es "permanente"


def consumo_permanente_gmm(cons_horario: pd.Series, max_componentes: int = 3) -> dict:
    """Consumo permanente con ML no supervisado.

    Mezcla gaussiana sobre log(consumo horario); el número de componentes (1 a 3) se elige
    con BIC (no se fuerza). El consumo permanente es el nivel típico de la componente más
    baja que cubre al menos el 15 % de las horas (las componentes más pequeñas son ceros o
    lecturas raras, no un consumo que esté siempre)."""
    x = np.log(cons_horario.dropna().clip(lower=0) + 0.01).to_numpy().reshape(-1, 1)
    mejor = None
    for k in range(1, max_componentes + 1):
        g = GaussianMixture(k, random_state=SEED, n_init=3).fit(x)
        if mejor is None or g.bic(x) < mejor[1].bic(x):
            mejor = (k, g)
    k, g = mejor
    medias, pesos = g.means_.ravel(), g.weights_
    i = next(j for j in np.argsort(medias) if pesos[j] >= PESO_MIN_BASE)
    return {"gmm_componentes": k, "consumo_permanente_kw": max(float(np.exp(medias[i]) - 0.01), 0.0),
            "gmm_peso_base": float(pesos[i])}


# ------------------------------------------------------------------ por hogar
def variables_hogar(consumos: pd.DataFrame, hogares: pd.DataFrame, facturas: pd.DataFrame,
                    conceptos: pd.DataFrame, punta: list[int] | None = None) -> pd.DataFrame:
    punta = supuestos.horas_punta() if punta is None else punta
    ini, fin = ventana_comun(consumos)
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]].copy()
    c["hora"] = c["date"].dt.hour
    dias = dias_completos(consumos, ini, fin)

    g = dias.groupby("id_service")
    v = pd.DataFrame({
        "dias_validos": g.size(),
        "kwh_dia": g["kwh"].mean(),
        "minimo_diario_kw": g["minimo"].median(),       # regla simple para contrastar con la GMM
        "cv_diario": g["kwh"].std() / g["kwh"].mean(),
        "inyeccion_kwh_dia": g["inyeccion"].mean(),
    })

    tot = c.groupby("id_service")["cons"].sum()
    for nombre, horas in BLOQUES.items():
        v[f"frac_{nombre}"] = c[c["hora"].isin(horas)].groupby("id_service")["cons"].sum() / tot
    v["frac_punta"] = c[c["hora"].isin(punta)].groupby("id_service")["cons"].sum() / tot
    v["kwh_punta_dia"] = v["frac_punta"] * v["kwh_dia"]
    v["p95_hora_kwh"] = c.groupby("id_service")["cons"].quantile(0.95)
    v["ratio_reactiva"] = c.groupby("id_service")["reactive_in"].sum() / tot

    dias["finde"] = dias["dia"].dt.day_of_week >= 5
    fs = dias.groupby(["id_service", "finde"])["kwh"].mean().unstack()
    v["ratio_finde"] = fs[True] / fs[False]
    d90 = dias.assign(t=(dias["dia"] - ini).dt.days)
    primero = d90[d90["t"] < 90].groupby("id_service")["kwh"].mean()
    ultimo = d90[d90["t"] >= (fin - ini).days - 90].groupby("id_service")["kwh"].mean()
    v["tendencia"] = ultimo / primero
    mes = dias.groupby(["id_service", dias["dia"].dt.to_period("M")])["kwh"].mean().unstack()
    v["amplitud_mensual"] = (mes.max(axis=1) - mes.min(axis=1)) / mes.mean(axis=1)

    # En hogares con autogeneración, `cons` de día es neto de la generación: se usa solo la madrugada.
    autogen = set(hogares.loc[hogares["senal_autogeneracion"], "id_service"])
    gmm = pd.DataFrame({
        h: consumo_permanente_gmm(d.loc[d["hora"].isin(BLOQUES["madrugada"]), "cons"] if h in autogen else d["cons"])
        for h, d in c.groupby("id_service")}).T
    v = v.join(gmm.astype(float))
    v["frac_permanente"] = (v["consumo_permanente_kw"] * 24 / v["kwh_dia"]).clip(upper=1)
    v["kwh_permanente_dia"] = v["consumo_permanente_kw"] * 24

    # facturación (dato observado, no supuesto)
    ea = conceptos[conceptos["concept"] == "Energía activa"]
    tarifa = ea.merge(facturas[["bill_key", "id_service"]], on="bill_key").groupby("id_service")["unit_value"].median()
    v["tarifa_kwh"] = tarifa
    react = conceptos[conceptos["concept"] == "Energía reactiva en exceso"]
    react = react.merge(facturas[["bill_key", "id_service"]], on="bill_key")
    v["reactiva_facturada_kvarh_mes"] = react.groupby("id_service")["quantity"].median()
    v["factura_mediana"] = facturas[facturas["payment_value"] > 0].groupby("id_service")["payment_value"].median()

    v = v.join(hogares.set_index("id_service")[["tipo_conexion", "senal_autogeneracion", "dias_caida_consumo",
                                                 "horas_falla_lectura"]])
    v.index.name = "id_service"
    v.attrs.update(ventana_ini=ini, ventana_fin=fin, punta=punta)
    return v.reset_index()


# ------------------------------------------------------------------ por factura
FEATURES_MORA = ["n_vencidas_sin_pago", "tasa_mora_conocida", "n_etiquetas_conocidas",
                 "dias_retraso_ultimo_pago", "intereses_mora_en_factura", "log_valor", "cambio_valor",
                 "kwh_30d"]


def variables_factura(facturas: pd.DataFrame, conceptos: pd.DataFrame, consumos: pd.DataFrame) -> pd.DataFrame:
    """Una fila por factura con lo conocido el día de su emisión (`date`)."""
    interes = set(conceptos.loc[conceptos["concept"].str.startswith("Intereses"), "bill_key"])
    diario = (consumos.assign(dia=consumos["date"].dt.normalize())
              .groupby(["id_service", "dia"])["cons"].sum(min_count=1))
    filas = []
    for _, b in facturas.sort_values(["id_service", "date"]).iterrows():
        t = b["date"]
        h = historial_conocido(facturas[facturas["id_service"] == b["id_service"]], t)
        vencidas = h[h["date_expiration"] < t]
        etiq = h[h["mora"].notna()]
        pagadas = h[h["date_payment"].notna()].sort_values("date")
        previos = h[h["payment_value"] > 0]["payment_value"]
        dd = diario.loc[b["id_service"]]
        ventana = dd[(dd.index >= t - pd.Timedelta(days=30)) & (dd.index < t)]
        filas.append({
            "bill_key": b["bill_key"], "id_service": b["id_service"], "date": t,
            "fecha_etiqueta": b["fecha_etiqueta"], "mora": b["mora"],
            "n_vencidas_sin_pago": int(vencidas["date_payment"].isna().sum()),
            "n_etiquetas_conocidas": len(etiq),
            "tasa_mora_conocida": float(etiq["mora"].mean()) if len(etiq) else np.nan,
            "dias_retraso_ultimo_pago": float((pagadas["date_payment"] - pagadas["date_expiration"]).dt.days.iloc[-1])
                                        if len(pagadas) else np.nan,
            "intereses_mora_en_factura": int(b["bill_key"] in interes),
            "log_valor": float(np.log1p(b["payment_value"])),
            "cambio_valor": float(b["payment_value"] / previos.median()) if len(previos) else np.nan,
            "kwh_30d": float(ventana.sum()) if ventana.notna().sum() >= 20 else np.nan,
        })
    return pd.DataFrame(filas)
