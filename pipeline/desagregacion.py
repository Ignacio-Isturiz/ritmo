"""NILM por categorías de uso: reparte el consumo de cada hora entre las categorías del reto.

Son ESTIMACIONES: no hay datos etiquetados por aparato, así que no se puede medir el acierto.
No se identifican aparatos específicos ni marcas.

Reparto de cada hora, en este orden (cada paso solo toma lo que dejó el anterior):
1. base: consumo hasta el nivel permanente del hogar (nevera y aparatos en espera).
2. potentes: en horas pico (>= factor x mediana del hogar y >= 0,6 kWh), lo que supera
   lo típico de esa hora del día (ducha eléctrica y otros aparatos potentes).
3. motores: energía reactiva por encima de la de base, pasada a kWh con tan(phi) supuesto
   (lavadora y otros motores).
4. noche: lo que queda entre las 18 y las 23 h (iluminación y TV).
5. sin_identificar: el resto.
Las cinco categorías suman exactamente el consumo medido. La inyección (paneles) va aparte.

El rango (min-max) sale de repetir el reparto cambiando los supuestos. La "estabilidad" dice
cuánto depende la cifra de esos supuestos; NO dice si la cifra es correcta.
"""
from __future__ import annotations

from itertools import product

import numpy as np
import pandas as pd

from pipeline import supuestos

CATEGORIAS = ["base", "potentes", "motores", "noche", "sin_identificar"]
NOMBRES = {
    "base": "Nevera y aparatos en espera",
    "potentes": "Ducha eléctrica y aparatos potentes",
    "motores": "Lavadora y otros motores",
    "noche": "Iluminación y TV",
    "sin_identificar": "Otros equipos",
}
HORAS_NOCHE = range(18, 23)
KWH_MIN_PICO = 0.6

# Supuestos que se varían para el rango. El primer valor de cada lista es el central.
REGLA_BASE = ["consumo_permanente_kw", "minimo_diario_kw"]
FACTOR_PICO = [3.0, 2.5, 3.5]
TAN_PHI = [1.0, 0.75, 1.33]  # factor de potencia de los motores: 0,71 / 0,80 / 0,60


def repartir_horas(c: pd.DataFrame, base_kw: float, factor_pico: float, tan_phi: float) -> pd.DataFrame:
    """Reparto hora a hora de UN hogar. `c` necesita date, cons y reactive_in."""
    cons = c["cons"].fillna(0).clip(lower=0)
    reactiva = c["reactive_in"].fillna(0).clip(lower=0)
    hora = c["date"].dt.hour

    base = cons.clip(upper=base_kw)
    resto = cons - base

    pico = (cons >= factor_pico * cons.median()) & (cons >= KWH_MIN_PICO)
    tipico = cons[~pico].groupby(hora[~pico]).median()
    tipico = hora.map(tipico).fillna(cons.median())
    potentes = np.minimum((cons - tipico).clip(lower=0), resto).where(pico, 0.0)
    resto = resto - potentes

    en_base = cons <= base_kw * 1.1
    reactiva_base = reactiva[en_base].median() if en_base.any() else reactiva.quantile(0.1)
    motores = np.minimum((reactiva - reactiva_base).clip(lower=0) / tan_phi, resto)
    resto = resto - motores

    noche = resto.where(hora.isin(HORAS_NOCHE), 0.0)
    return pd.DataFrame({"base": base, "potentes": potentes, "motores": motores,
                         "noche": noche, "sin_identificar": resto - noche}, index=c.index)


def _estabilidad(central: float, lo: float, hi: float) -> str:
    ancho = (hi - lo) / max(central, 1e-9)
    return "alta" if ancho <= 0.3 else "media" if ancho <= 0.8 else "baja"


def desagregar(variables: pd.DataFrame, consumos: pd.DataFrame) -> pd.DataFrame:
    """Una fila por hogar y categoría: kWh/mes (30 días), cuánto cae en punta, rango y estabilidad."""
    ini, fin = variables.attrs.get("ventana_ini"), variables.attrs.get("ventana_fin")
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin)
                 & ~consumos["sin_dato"] & consumos["cons"].notna()]
    v = variables.set_index("id_service")
    filas = []
    for h, d in c.groupby("id_service"):
        a_mes = 24 * 30 / len(d)
        corridas = [repartir_horas(d, float(v.loc[h, regla]), f, t).sum() * a_mes
                    for regla, f, t in product(REGLA_BASE, FACTOR_PICO, TAN_PHI)]
        todas = pd.DataFrame(corridas)
        central, total = corridas[0], d["cons"].sum() * a_mes
        horas = repartir_horas(d, float(v.loc[h, REGLA_BASE[0]]), FACTOR_PICO[0], TAN_PHI[0])
        en_punta = horas[d["date"].dt.hour.isin(supuestos.horas_punta())].sum() * a_mes
        autogen = bool(v.loc[h, "senal_autogeneracion"])
        for cat in CATEGORIAS:
            lo, hi = float(todas[cat].min()), float(todas[cat].max())
            filas.append({
                "id_service": h, "categoria": cat, "nombre": NOMBRES[cat],
                "kwh_mes": float(central[cat]), "kwh_mes_punta": float(en_punta[cat]),
                "kwh_mes_min": lo, "kwh_mes_max": hi,
                "fraccion": float(central[cat] / total) if total else 0.0,
                # Con paneles el medidor no ve el consumo real de día.
                "estabilidad": "baja" if autogen else _estabilidad(float(central[cat]), lo, hi),
                "autogeneracion": autogen,
            })
    return pd.DataFrame(filas)
