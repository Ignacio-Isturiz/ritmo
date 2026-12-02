"""Exploración (sección 3): tablas y gráficas descriptivas, sin modelos."""
from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


def _guardar(fig, ruta):
    if ruta is not None:
        Path(ruta).parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(ruta, dpi=120, bbox_inches="tight")
    return fig


def curva_horaria(consumos: pd.DataFrame, ini, fin) -> pd.DataFrame:
    """Participación de cada hora en el consumo del hogar (filas suman 1)."""
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]]
    t = c.groupby(["id_service", c["date"].dt.hour])["cons"].sum().unstack()
    return t.div(t.sum(axis=1), axis=0)


def grafica_curva_horaria(curva: pd.DataFrame, punta: list[int], ruta=None):
    fig, ax = plt.subplots(figsize=(11, 6))
    im = ax.imshow(curva.values * 100, aspect="auto", cmap="magma")
    ax.set_yticks(range(len(curva)), curva.index)
    ax.set_xticks(range(24), range(24))
    for h in punta:
        ax.axvline(h - 0.5, color="cyan", lw=0.6, ls="--")
    ax.set_xlabel("hora del día (líneas: punta supuesta)")
    ax.set_title("Participación de cada hora en el consumo diario (%)")
    fig.colorbar(im, ax=ax, label="% del consumo")
    return _guardar(fig, ruta)


def demanda_conjunta(consumos: pd.DataFrame, ini, fin) -> pd.DataFrame:
    """Suma de los 22 hogares hora a hora (kW medio en la hora): media y percentil 95 por hora del día."""
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin)]
    agg = c.groupby("date")["cons"].sum(min_count=1)
    return agg.groupby(agg.index.hour).agg(media_kw="mean", p95_kw=lambda s: s.quantile(0.95), max_kw="max")


def consumo_mensual(consumos: pd.DataFrame) -> pd.DataFrame:
    """kWh/día medio por hogar y mes (solo días completos)."""
    d = (consumos.assign(dia=consumos["date"].dt.normalize())
         .groupby(["id_service", "dia"])["cons"].agg(["sum", "count"]))
    d = d[d["count"] == 24].reset_index()
    return d.groupby(["id_service", d["dia"].dt.to_period("M")])["sum"].mean().unstack()


def grafica_mensual(mensual: pd.DataFrame, ruta=None):
    fig, ax = plt.subplots(figsize=(11, 4))
    rel = mensual.div(mensual.mean(axis=1), axis=0)
    for h, fila in rel.iterrows():
        ax.plot(fila.index.astype(str), fila.values, color="grey", alpha=0.4, lw=1)
    ax.plot(rel.columns.astype(str), rel.median().values, color="crimson", lw=2.5, label="mediana de hogares")
    ax.axhline(1, color="k", lw=0.5)
    ax.set_ylabel("kWh/día relativo a la media del hogar")
    ax.tick_params(axis="x", rotation=45)
    ax.legend()
    ax.set_title("Estacionalidad: consumo mensual relativo de cada hogar")
    return _guardar(fig, ruta)


def facturado_vs_medido(facturas: pd.DataFrame, conceptos: pd.DataFrame, consumos: pd.DataFrame) -> pd.DataFrame:
    """kWh de 'Energía activa' facturados vs kWh medidos entre la factura anterior y la actual."""
    ea = conceptos[conceptos["concept"] == "Energía activa"].groupby("bill_key")["quantity"].sum()
    f = facturas.sort_values(["id_service", "date"]).copy()
    f["kwh_facturado"] = f["bill_key"].map(ea)
    f["desde"] = f.groupby("id_service")["date"].shift()
    diario = consumos.groupby(["id_service", consumos["date"].dt.normalize()])["cons"].agg(["sum", "count"])
    medidos, cobertura = [], []
    for r in f.itertuples():
        if pd.isna(r.desde):
            medidos.append(np.nan); cobertura.append(np.nan); continue
        d = diario.loc[r.id_service]
        d = d[(d.index >= r.desde) & (d.index < r.date)]
        medidos.append(d["sum"].sum()); cobertura.append(d["count"].sum() / max(len(d) * 24, 1))
    f["kwh_medido"] = medidos
    f["cobertura_horas"] = cobertura
    f["razon"] = f["kwh_facturado"] / f["kwh_medido"]
    return f[["bill_key", "id_service", "desde", "date", "kwh_facturado", "kwh_medido", "cobertura_horas", "razon"]]


def correlaciones(tabla: pd.DataFrame, columnas: list[str]) -> pd.DataFrame:
    """Correlación de Spearman (por rangos: robusta con 22 hogares y valores extremos)."""
    return tabla[columnas].astype(float).corr(method="spearman")


def grafica_correlaciones(corr: pd.DataFrame, ruta=None):
    fig, ax = plt.subplots(figsize=(9, 7))
    im = ax.imshow(corr.values, cmap="RdBu_r", vmin=-1, vmax=1)
    ax.set_xticks(range(len(corr)), corr.columns, rotation=60, ha="right")
    ax.set_yticks(range(len(corr)), corr.index)
    for i in range(len(corr)):
        for j in range(len(corr)):
            ax.text(j, i, f"{corr.values[i, j]:.2f}", ha="center", va="center", fontsize=7)
    fig.colorbar(im, ax=ax, label="Spearman")
    ax.set_title("Correlaciones entre hogares (n = 22: |r| < 0.42 no es distinguible de 0 al 5%)")
    return _guardar(fig, ruta)


def mora_por_mes(facturas: pd.DataFrame) -> pd.DataFrame:
    et = facturas[facturas["mora"].notna()].assign(mora=lambda d: d["mora"].astype(float))
    return et.pivot_table(index="id_service", columns=et["date"].dt.to_period("M"), values="mora", aggfunc="max")


def grafica_mora(mm: pd.DataFrame, ruta=None):
    fig, ax = plt.subplots(figsize=(11, 6))
    ax.imshow(mm.to_numpy(dtype=float, na_value=np.nan), aspect="auto", cmap="RdYlGn_r", vmin=0, vmax=1)
    ax.set_yticks(range(len(mm)), mm.index)
    ax.set_xticks(range(mm.shape[1]), mm.columns.astype(str), rotation=45, ha="right")
    ax.set_title("Mora por factura (rojo = mora, verde = sin mora, blanco = sin etiqueta)")
    return _guardar(fig, ruta)


def grafica_ice(tabla: pd.DataFrame, ruta=None):
    t = tabla.sort_values("ICE")
    fig, ax = plt.subplots(figsize=(9, 7))
    colores = t["banda"].map({"atención": "#d62728", "medio": "#ff7f0e", "bueno": "#2ca02c"})
    ax.barh(t.index, t["ICE"], color=colores)
    ax.errorbar(t["ICE"], range(len(t)), xerr=[t["ICE"] - t["ice_p5"], t["ice_p95"] - t["ICE"]],
                fmt="none", ecolor="k", capsize=2, lw=0.8)
    for x in (40, 60):
        ax.axvline(x, color="grey", ls="--", lw=0.6)
    ax.set_xlim(0, 100)
    ax.set_xlabel("ICE (barras: P5-P95 con pesos aleatorios)")
    ax.set_title("ICE por hogar (rojo: atención, naranja: medio, verde: bueno)")
    return _guardar(fig, ruta)


def grafica_ritmos(curvas: pd.DataFrame, ritmos: pd.DataFrame, ruta):
    """Las dos curvas de ritmo y la mezcla de cada hogar."""
    import matplotlib.pyplot as plt

    fig, (a, b) = plt.subplots(1, 2, figsize=(12, 4.5), gridspec_kw={"width_ratios": [1, 1.3]})
    for col, color, nombre in [("dia", "#d56b00", "De día"), ("noche", "#2a6fb0", "De noche")]:
        a.plot(curvas.index, 100 * curvas[col], color=color, linewidth=2, label=nombre)
    a.set(title="Los dos ritmos", xlabel="Hora del día", ylabel="% del consumo del ritmo")
    a.legend()
    t = ritmos["ritmo_dia"].dropna().sort_values()
    b.bar(t.index, 100 * t, color="#d56b00", label="De día")
    b.bar(t.index, 100 * (1 - t), bottom=100 * t, color="#2a6fb0", label="De noche")
    b.set(title="Mezcla de cada hogar", ylabel="%")
    b.tick_params(axis="x", rotation=90)
    fig.tight_layout()
    fig.savefig(ruta, dpi=130)
    plt.close(fig)
    return fig
