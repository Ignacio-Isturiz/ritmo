"""Perfiles de hogar (sección 7): K-means sobre pocas variables de forma y nivel.

No se fuerza el número de grupos:
- se prueban k = 2..6;
- calidad: silueta (qué tan separados están los grupos);
- estabilidad: se remuestrean hogares 200 veces y se mide cuánto coincide la asignación
  con la original (ARI ajustado; 1 = idéntica, 0 = al azar);
- se elige el k con mayor silueta entre los que tienen estabilidad >= 0.6.
  Si ninguno la tiene, o la mejor silueta es < 0.25, se declara que NO hay grupos claros.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import StandardScaler

from pipeline.config import SEED

VARIABLES = ["log_kwh_dia", "frac_permanente", "frac_madrugada", "frac_manana", "frac_noche"]
ESTABILIDAD_MIN = 0.6
SILUETA_MIN = 0.25


def matriz(v: pd.DataFrame) -> pd.DataFrame:
    x = v.set_index("id_service").assign(log_kwh_dia=lambda d: np.log(d["kwh_dia"]))[VARIABLES]
    return x


def _km(k, seed=SEED):
    return KMeans(k, n_init=10, random_state=seed)


def evaluar_k(x: pd.DataFrame, ks=range(2, 7), n_boot: int = 200) -> pd.DataFrame:
    z = StandardScaler().fit_transform(x)
    rng = np.random.default_rng(SEED)
    filas = []
    for k in ks:
        base = _km(k).fit(z)
        etiquetas = base.labels_
        aris = []
        for _ in range(n_boot):
            idx = rng.choice(len(z), len(z), replace=True)
            if len(np.unique(idx)) <= k:
                continue
            m = _km(k, seed=int(rng.integers(1e6))).fit(z[idx])
            aris.append(adjusted_rand_score(etiquetas, m.predict(z)))
        ward = AgglomerativeClustering(k, linkage="ward").fit_predict(z)
        tam = np.bincount(etiquetas)
        filas.append({"k": k, "silueta": silhouette_score(z, etiquetas), "estabilidad_ari": float(np.mean(aris)),
                      "acuerdo_con_ward": adjusted_rand_score(etiquetas, ward),
                      "grupo_mas_pequeno": int(tam.min()), "tamanos": "/".join(map(str, sorted(tam, reverse=True)))})
    return pd.DataFrame(filas)


def elegir_k(ev: pd.DataFrame) -> tuple[int | None, str]:
    ok = ev[(ev["estabilidad_ari"] >= ESTABILIDAD_MIN) & (ev["grupo_mas_pequeno"] >= 2)]
    if ok.empty:
        estables = ev[ev["estabilidad_ari"] >= ESTABILIDAD_MIN]["k"].tolist()
        extra = f" (k={estables} es estable pero deja algún grupo de 1 hogar)" if estables else ""
        return None, f"Ningún k es estable con grupos de al menos 2 hogares{extra}: no hay grupos claros"
    mejor = ok.sort_values("silueta", ascending=False).iloc[0]
    if mejor["silueta"] < SILUETA_MIN:
        return None, f"El mejor k estable ({int(mejor['k'])}) tiene silueta {mejor['silueta']:.2f} < {SILUETA_MIN}: estructura débil"
    return int(mejor["k"]), (f"k={int(mejor['k'])}: silueta {mejor['silueta']:.2f}, estabilidad {mejor['estabilidad_ari']:.2f}, "
                             f"acuerdo con Ward {mejor['acuerdo_con_ward']:.2f}")


def ajustar(x: pd.DataFrame, k: int) -> pd.Series:
    z = StandardScaler().fit_transform(x)
    et = _km(k).fit(z).labels_
    # Ordenar grupos por consumo medio para que el número tenga sentido (0 = menor consumo)
    orden = pd.Series(x["log_kwh_dia"].to_numpy()).groupby(et).mean().sort_values().index
    mapa = {g: i for i, g in enumerate(orden)}
    return pd.Series([mapa[e] for e in et], index=x.index, name="grupo")


def describir(v: pd.DataFrame, grupos: pd.Series) -> pd.DataFrame:
    d = v.set_index("id_service").join(grupos)
    cols = ["kwh_dia", "frac_permanente", "frac_madrugada", "frac_manana", "frac_tarde", "frac_noche", "frac_punta"]
    t = d.groupby("grupo")[cols].mean().round(3)
    t.insert(0, "hogares", d.groupby("grupo").size())
    t["miembros"] = d.groupby("grupo").apply(lambda g: ", ".join(g.index), include_groups=False)
    return t


def nombrar(desc: pd.DataFrame) -> dict:
    """Nombre descriptivo por grupo a partir de sus medias (relativo al promedio de grupos)."""
    nombres = {}
    prom = desc.mean(numeric_only=True)
    for g, r in desc.iterrows():
        nivel = "alto consumo" if r["kwh_dia"] > prom["kwh_dia"] * 1.15 else \
                "bajo consumo" if r["kwh_dia"] < prom["kwh_dia"] * 0.85 else "consumo medio"
        rasgos = []
        if r["frac_permanente"] > prom["frac_permanente"] * 1.1:
            rasgos.append("permanente alto")
        if r["frac_noche"] > prom["frac_noche"] * 1.08:
            rasgos.append("nocturno")
        if r["frac_manana"] > prom["frac_manana"] * 1.08:
            rasgos.append("matutino")
        nombres[g] = f"G{g}: {nivel}" + (f", {', '.join(rasgos)}" if rasgos else "")
    return nombres
