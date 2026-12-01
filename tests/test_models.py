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
