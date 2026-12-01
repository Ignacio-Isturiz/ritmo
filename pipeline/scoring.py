"""Scoring (sección 8): ICE 0-100, subíndices, pesos, sensibilidad y segmento descriptivo.

ICE = Índice de Comportamiento Energético. 100 = mejor (consumo más eficiente y menor
riesgo de pago); 0 = peor. Los subíndices de energía son RELATIVOS a los 22 hogares
(rango percentil), el de pago es absoluto (1 - probabilidad de mora del scoring final).
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

from pipeline.config import SEED

PESOS = {"permanente": 0.30, "pago": 0.25, "punta": 0.20, "intensidad": 0.15, "reactiva": 0.10}
JUSTIFICACION = {
    "permanente": "Mayor energía evitable sin cambiar hábitos y base del plan El Niño; medida con dos métodos que coinciden.",
    "pago": "La capacidad de pago define el riesgo ante el alza; viene de un modelo con desempeño limitado, por eso no domina.",
    "punta": "El consumo en punta es el que pesa en la demanda del sistema (MW); se puede mover sin ahorrar.",
    "intensidad": "Más kWh/día = más exposición al precio, pero sin saber cuántas personas viven en el hogar no es solo conducta.",
    "reactiva": "Se cobra como 'energía reactiva en exceso', pero mueve poca energía.",
}
FUENTES = {"permanente": "frac_permanente", "punta": "frac_punta", "intensidad": "kwh_dia", "reactiva": "ratio_reactiva"}
BANDAS = [(0, 40, "atención"), (40, 60, "medio"), (60, 101, "bueno")]


def _rango_invertido(s: pd.Series) -> pd.Series:
    """100 al menor valor, 0 al mayor (rango percentil entre los hogares con dato)."""
    r = s.rank(method="average")
    n = s.notna().sum()
    return 100 * (1 - (r - 1) / (n - 1))


def subindices(v: pd.DataFrame, prob_final: pd.Series) -> pd.DataFrame:
    d = v.set_index("id_service")
    s = pd.DataFrame(index=d.index)
    for nombre, col in FUENTES.items():
        serie = d[col].copy()
        if nombre == "permanente":
            serie[d["senal_autogeneracion"].astype(bool)] = np.nan  # no medible con autogeneración
        s[nombre] = _rango_invertido(serie)
    s["pago"] = 100 * (1 - prob_final.reindex(d.index))
    return s


def ice(s: pd.DataFrame, pesos: dict = PESOS) -> pd.Series:
    w = pd.Series(pesos)
    num = (s[w.index] * w).sum(axis=1, min_count=1)
    den = s[w.index].notna().mul(w).sum(axis=1)       # pesos renormalizados si falta un subíndice
    return (num / den).round(1)


def banda(x: float) -> str:
    for lo, hi, nombre in BANDAS:
        if lo <= x < hi:
            return nombre
    return "sin dato"


def sensibilidad(s: pd.DataFrame, n_aleatorio: int = 1000, concentracion: float = 20) -> pd.DataFrame:
    base = ice(s)
    base_banda = base.map(banda)
    escenarios = {"iguales": {k: 1 / len(PESOS) for k in PESOS}}
    for k in PESOS:
        escenarios[f"sin {k}"] = {j: w for j, w in PESOS.items() if j != k}
    filas = []
    for nombre, w in escenarios.items():
        alt = ice(s, w)
        filas.append({"escenario": nombre, "spearman_vs_base": spearmanr(base, alt)[0],
                      "max_cambio_puesto": int((base.rank() - alt.rank()).abs().max()),
                      "cambian_banda": int((alt.map(banda) != base_banda).sum())})
    rng = np.random.default_rng(SEED)
    rhos, cambios, bandas = [], [], []
    for _ in range(n_aleatorio):
        w = dict(zip(PESOS, rng.dirichlet(np.array(list(PESOS.values())) * concentracion)))
        alt = ice(s, w)
        rhos.append(spearmanr(base, alt)[0])
        cambios.append((base.rank() - alt.rank()).abs().max())
        bandas.append((alt.map(banda) != base_banda).sum())
    filas.append({"escenario": f"{n_aleatorio} pesos aleatorios (Dirichlet alrededor de la base), mediana",
                  "spearman_vs_base": float(np.median(rhos)), "max_cambio_puesto": int(np.median(cambios)),
                  "cambian_banda": int(np.median(bandas))})
    filas.append({"escenario": f"{n_aleatorio} pesos aleatorios, peor 5%",
                  "spearman_vs_base": float(np.percentile(rhos, 5)), "max_cambio_puesto": int(np.percentile(cambios, 95)),
                  "cambian_banda": int(np.percentile(bandas, 95))})
    return pd.DataFrame(filas)


def estabilidad_hogar(s: pd.DataFrame, n_aleatorio: int = 1000, concentracion: float = 20) -> pd.DataFrame:
    """Rango de ICE de cada hogar con pesos aleatorios (P5-P95)."""
    rng = np.random.default_rng(SEED)
    sims = []
    for _ in range(n_aleatorio):
        w = dict(zip(PESOS, rng.dirichlet(np.array(list(PESOS.values())) * concentracion)))
        sims.append(ice(s, w))
    m = pd.concat(sims, axis=1)
    return pd.DataFrame({"ice_p5": m.quantile(0.05, axis=1).round(1), "ice_p95": m.quantile(0.95, axis=1).round(1)})


PRIORIDAD_RASGO = [("autogeneracion", "autogenera"), ("carga_permanente", "permanente alto"),
                   ("uso_en_punta", "punta alta"), ("consumo_diurno", "diurno alto"),
                   ("componente_reactiva", "reactiva alta")]


def segmento_descriptivo(v: pd.DataFrame, pistas: pd.DataFrame) -> pd.Series:
    """Segmento por regla (no ML): nivel de consumo (tercios de kWh/día) + rasgo con confianza alta."""
    d = v.set_index("id_service")
    nivel = pd.qcut(d["kwh_dia"], 3, labels=["bajo", "medio", "alto"]).astype(str)
    alta = pistas[pistas["confianza"] == "alta"].groupby("id_service")["pista"].apply(set)
    seg = {}
    for h in d.index:
        rasgo = next((nom for p, nom in PRIORIDAD_RASGO if p in alta.get(h, set())), "sin rasgo dominante")
        seg[h] = f"consumo {nivel[h]} · {rasgo}"
    return pd.Series(seg, name="segmento")


def tabla_ice(v: pd.DataFrame, s: pd.DataFrame, seg: pd.Series, prob_final: pd.Series,
              prob_oos: pd.DataFrame | None = None) -> pd.DataFrame:
    t = s.round(1).add_prefix("sub_")
    t.insert(0, "ICE", ice(s))
    t.insert(1, "banda", t["ICE"].map(banda))
    t = t.join(estabilidad_hogar(s))
    t.insert(2, "segmento", seg)
    t["prob_mora_final"] = prob_final.round(3)
    if prob_oos is not None:
        t = t.join(prob_oos)
    d = v.set_index("id_service")
    t["kwh_dia"] = d["kwh_dia"].round(2)
    t["autogeneracion"] = d["senal_autogeneracion"].astype(bool)
    t["puesto"] = t["ICE"].rank(ascending=False, method="min").astype(int)
    return t.sort_values("ICE", ascending=False)
