"""Modelos (sección 7): segmentación y mora."""
import json

import numpy as np
import pandas as pd
import pytest

from pipeline import split
from pipeline.models import delinquency as D
from pipeline.models import segmentation as S


def test_elegir_k_no_fuerza_grupos():
    ev = pd.DataFrame({"k": [2, 3], "silueta": [0.5, 0.4], "estabilidad_ari": [0.4, 0.5],
                       "acuerdo_con_ward": [1, 1], "grupo_mas_pequeno": [5, 4]})
    assert S.elegir_k(ev)[0] is None
    ev["estabilidad_ari"] = [0.7, 0.9]
    assert S.elegir_k(ev)[0] == 2
    ev["silueta"] = [0.1, 0.2]
    assert S.elegir_k(ev)[0] is None


def test_kmeans_encuentra_grupos_claros_sinteticos():
    rng = np.random.default_rng(0)
    x = pd.DataFrame(np.vstack([rng.normal(0, 0.1, (8, 5)), rng.normal(3, 0.1, (8, 5))]),
                     columns=S.VARIABLES, index=[f"H{i}" for i in range(16)])
    ev = S.evaluar_k(x, ks=[2, 3], n_boot=30)
    assert S.elegir_k(ev)[0] == 2


def test_pipeline_imputa_y_escala_solo_con_train():
    tr = pd.DataFrame({"a": [1.0, 2.0, np.nan, 4.0], "y": [0, 1, 0, 1]})
    m = D.modelo(1.0, None).fit(tr[["a"]], tr["y"])
    imp, esc = m[0], m[1]
    assert imp.statistics_[0] == 2.0                      # mediana de train
    assert np.isclose(esc.mean_[0], np.mean([1, 2, 2, 4]))


def test_umbral_max_f1():
    y = np.array([0, 0, 1, 1])
    p = np.array([0.1, 0.2, 0.8, 0.9])
    assert D.mejor_umbral(y, p) == 0.8


def test_seleccion_usa_solo_train_y_val(vf, monkeypatch):
    d = split.asignar_bloques(vf)
    vistos = []
    original = D.modelo

    def espia(c, peso):
        m = original(c, peso)
        fit = m.fit
        m.fit = lambda X, y: (vistos.append(set(X.index)), fit(X, y))[1]
        return m
    monkeypatch.setattr(D, "modelo", espia)
    D.seleccionar(d)
    idx_test = set(d.index[d["bloque"] == "test"])
    idx_val = set(d.index[d["bloque"] == "val"])
    assert all(s.isdisjoint(idx_test) and s.isdisjoint(idx_val) for s in vistos)


def test_congelar_y_test_una_vez(vf, tmp_path):
    d = split.asignar_bloques(vf)
    cfg, _, _ = D.seleccionar(d)
    cfg = D.congelar(cfg, tmp_path / "cfg.json")
    r1 = D.evaluar_test(d, tmp_path / "cfg.json", tmp_path / "res.json", bootstrap=50)
    r2 = D.evaluar_test(d, tmp_path / "cfg.json", tmp_path / "res.json", bootstrap=50)
    assert not r1["reutilizado"] and r2["reutilizado"]
    assert json.loads((tmp_path / "res.json").read_text())["huella"] == cfg["huella"]
    assert r1["todos"]["modelo"]["n"] == (d["bloque"] == "test").sum()
    assert r1["sin_H15"]["modelo"]["n"] == ((d["bloque"] == "test") & (d["id_service"] != "H15")).sum()


def _formas_sinteticas():
    """6 hogares: 3 consumen de día y 3 de noche, con ruido."""
    rng = np.random.default_rng(0)
    horas = np.arange(24)
    dia = np.exp(-((horas - 12) ** 2) / 18)
    noche = np.exp(-((horas - 22) ** 2) / 18) + np.exp(-((horas + 2) ** 2) / 18)
    filas, indice = [], []
    for i in range(6):
        for d in pd.date_range("2026-01-01", periods=40):
            x = (dia if i < 3 else noche) + rng.uniform(0, 0.05, 24)
            filas.append(x / x.sum())
            indice.append((f"H{i}", d))
    return pd.DataFrame(filas, index=pd.MultiIndex.from_tuples(indice), columns=horas)


def test_ritmos_separan_dia_y_noche():
    pesos, curvas = S.ajustar_ritmos(_formas_sinteticas())
    assert 9 <= curvas["dia"].idxmax() <= 15
    t = S.ritmos_hogar(pesos, pd.Timestamp("2026-01-01"), pd.Timestamp("2026-02-10"), [f"H{i}" for i in range(7)])
    assert (t.loc[["H0", "H1", "H2"], "perfil_ritmo"] == "diurno").all()
    assert (t.loc[["H3", "H4", "H5"], "perfil_ritmo"] == "nocturno").all()
    assert t.loc["H6", "perfil_ritmo"] == "no evaluable"
    assert not t["cambio_ritmo"].any()


def test_formas_excluyen_dias_incompletos_vacios_y_hogares():
    horas = pd.date_range("2026-01-01", periods=24 * 6, freq="h")
    c = pd.concat([pd.DataFrame({"id_service": h, "date": horas, "cons": 1.0, "sin_dato": False}) for h in "AB"])
    c.loc[(c["date"].dt.day == 2) & (c["id_service"] == "A"), "cons"] = 0.01
    c.loc[(c["date"] == pd.Timestamp("2026-01-03 05:00")) & (c["id_service"] == "A"), "sin_dato"] = True
    f = S.formas_diarias(c, horas[0], horas[-1] + pd.Timedelta(hours=1), excluir=["B"])
    assert set(f.index.get_level_values(0)) == {"A"}
    assert len(f) == 4
    assert np.allclose(f.sum(axis=1), 1)


def test_congelar_conserva_la_hora_si_no_cambia(tmp_path):
    ruta = tmp_path / "c.json"
    primero = D.congelar({"C": 1}, ruta)
    ruta.write_text(json.dumps(dict(primero, congelado_en="2000-01-01T00:00:00")), encoding="utf-8")
    assert D.congelar({"C": 1}, ruta)["congelado_en"] == "2000-01-01T00:00:00"
    assert D.congelar({"C": 2}, ruta)["congelado_en"] != "2000-01-01T00:00:00"
