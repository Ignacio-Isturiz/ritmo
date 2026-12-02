"""Perfiles de hogar (sección 7): K-means sobre hogares y ritmos diarios (NMF).

No se fuerza el número de grupos:
- se prueban k = 2..6;
- calidad: silueta (qué tan separados están los grupos);
- estabilidad: se remuestrean hogares 200 veces y se mide cuánto coincide la asignación
  con la original (ARI ajustado; 1 = idéntica, 0 = al azar);
- se elige el k con mayor silueta entre los que tienen estabilidad >= 0.6.
  Si ninguno la tiene, o la mejor silueta es < 0.25, se declara que NO hay grupos claros.

Como los hogares no forman grupos, se describen con RITMOS: pocas curvas de 24 h (factorización
no negativa, NMF) que cada día mezcla. Un hogar es su mezcla media, un valor continuo.
- se prueban k = 2..6 ritmos;
- estabilidad: se remuestrean hogares y se empareja cada curva con la original (similitud coseno
  de la peor pareja). Se acepta si la media es >= 0.90 y el percentil 10 >= 0.80;
- control: lo mismo con las horas barajadas dentro de cada día.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.optimize import linear_sum_assignment
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import NMF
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


# ------------------------------------------------------------------ ritmos diarios (NMF)
SIMILITUD_MIN = 0.90
SIMILITUD_P10_MIN = 0.80
DIA_VACIO = 0.25  # un día con menos del 25 % del consumo mediano del hogar no tiene forma que leer
# Cortes para nombrar la mezcla (decisión nuestra: los hogares forman un continuo)
NOCTURNO_BAJO = 0.45  # menos de este ritmo de día -> «nocturno»
DIURNO_DESDE = 0.60  # desde este ritmo de día -> «diurno»
CAMBIO_MIN = 0.10  # diferencia entre las dos mitades del periodo para avisar un cambio


def formas_diarias(consumos: pd.DataFrame, ini, fin, excluir=()) -> pd.DataFrame:
    """Una fila por hogar y día completo: reparto del consumo en las 24 h (suma 1), suavizado 1-2-1."""
    c = consumos[(consumos["date"] >= ini) & (consumos["date"] < fin) & ~consumos["sin_dato"]]
    c = c[~c["id_service"].isin(set(excluir))]
    c = c.assign(dia=c["date"].dt.normalize(), hora=c["date"].dt.hour)
    m = c.pivot_table(index=["id_service", "dia"], columns="hora", values="cons").dropna()
    total = m.sum(axis=1)
    m = m[(total > 0) & (total >= DIA_VACIO * total.groupby(level=0).transform("median"))]
    a = m.div(m.sum(axis=1), axis=0).to_numpy()
    a = (np.roll(a, 1, 1) + 2 * a + np.roll(a, -1, 1)) / 4
    return pd.DataFrame(a, index=m.index, columns=m.columns)


def _nmf(x: np.ndarray, k: int):
    """Devuelve el modelo, el peso de cada ritmo por fila (suma 1) y las curvas (cada una suma 1)."""
    modelo = NMF(k, init="nndsvda", max_iter=600, random_state=SEED)
    w = modelo.fit_transform(x)
    escala = modelo.components_.sum(axis=1)
    w = w * escala
    return modelo, w / w.sum(axis=1, keepdims=True), modelo.components_ / escala[:, None]


def _peor_similitud(a: np.ndarray, b: np.ndarray) -> float:
    s = (a / np.linalg.norm(a, axis=1)[:, None]) @ (b / np.linalg.norm(b, axis=1)[:, None]).T
    i, j = linear_sum_assignment(-s)
    return float(s[i, j].min())


def _estabilidad(x: np.ndarray, hogar: np.ndarray, k: int, n_boot: int) -> tuple[float, float]:
    base = _nmf(x, k)[2]
    filas = {h: np.flatnonzero(hogar == h) for h in np.unique(hogar)}
    rng = np.random.default_rng(SEED)
    sims = []
    for _ in range(n_boot):
        idx = np.concatenate([filas[h] for h in rng.choice(list(filas), len(filas))])
        sims.append(_peor_similitud(base, _nmf(x[idx], k)[2]))
    return float(np.mean(sims)), float(np.percentile(sims, 10))


def evaluar_ritmos(formas: pd.DataFrame, ks=range(2, 7), n_boot: int = 60) -> pd.DataFrame:
    x = formas.to_numpy()
    hogar = formas.index.get_level_values(0).to_numpy()
    rng = np.random.default_rng(SEED)
    barajado = np.array([rng.permutation(fila) for fila in x])
    salida = []
    for k in ks:
        modelo = _nmf(x, k)[0]
        resto = ((x - modelo.transform(x) @ modelo.components_) ** 2).sum()
        media, p10 = _estabilidad(x, hogar, k, n_boot)
        salida.append({"k": k, "similitud": media, "similitud_p10": p10,
                       "control_barajado": _estabilidad(barajado, hogar, k, n_boot)[0],
                       "explica": float(1 - resto / ((x - x.mean(axis=0)) ** 2).sum()),
                       "estable": media >= SIMILITUD_MIN and p10 >= SIMILITUD_P10_MIN})
    return pd.DataFrame(salida)


def ajustar_ritmos(formas: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Dos ritmos. Devuelve (peso del ritmo de día en cada hogar-día, curvas «dia» y «noche»)."""
    _, w, curvas = _nmf(formas.to_numpy(), 2)
    dia = int(np.argmax(curvas[:, 6:18].sum(axis=1)))  # el de día es el que más consume entre 6 y 18 h
    pesos = pd.DataFrame({"ritmo_dia": w[:, dia]}, index=formas.index)
    return pesos, pd.DataFrame({"dia": curvas[dia], "noche": curvas[1 - dia]},
                               index=pd.Index(formas.columns, name="hora"))


def nombre_ritmo(peso_dia: float) -> str:
    if pd.isna(peso_dia):
        return "no evaluable"
    if peso_dia < NOCTURNO_BAJO:
        return "nocturno"
    return "diurno" if peso_dia >= DIURNO_DESDE else "mixto"


def ritmos_hogar(pesos: pd.DataFrame, ini, fin, hogares) -> pd.DataFrame:
    """Mezcla media por hogar y en cada mitad del periodo. Sin formas, el hogar queda «no evaluable»."""
    primera = pesos.index.get_level_values(1) < ini + (fin - ini) / 2
    t = pd.DataFrame(index=pd.Index(sorted(hogares), name="id_service"))
    partes = [("ritmo_dia", pesos), ("ritmo_dia_mitad1", pesos[primera]), ("ritmo_dia_mitad2", pesos[~primera])]
    for columna, filas in partes:
        t[columna] = filas["ritmo_dia"].groupby(level=0).mean().reindex(t.index).round(3)
    t["perfil_ritmo"] = t["ritmo_dia"].map(nombre_ritmo)
    t["cambio_ritmo"] = (t["ritmo_dia_mitad2"] - t["ritmo_dia_mitad1"]).abs() >= CAMBIO_MIN
    return t
