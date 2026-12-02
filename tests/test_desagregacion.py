"""NILM por categorías de uso: coherencia con el consumo total y casos conocidos."""
import numpy as np
import pandas as pd
import pytest

from pipeline import desagregacion as des


def _hogar_sintetico():
    fechas = pd.date_range("2026-01-01", periods=24 * 10, freq="h")
    c = pd.DataFrame({"date": fechas, "cons": 0.1, "reactive_in": 0.01})
    c.loc[c["date"].dt.hour == 6, "cons"] = 1.1       # pulso fuerte diario
    c.loc[c["date"].dt.hour == 20, "cons"] = 0.2      # subida moderada de noche
    return c


def test_reparto_sintetico():
    c = _hogar_sintetico()
    r = des.repartir_horas(c, base_kw=0.1, factor_pico=3.0, tan_phi=1.0)
    assert np.allclose(r.sum(axis=1), c["cons"])
    assert r["base"].sum() == pytest.approx(0.1 * len(c))
    assert r["potentes"].sum() == pytest.approx(1.0 * 10)
    assert r["noche"].sum() == pytest.approx(0.1 * 10)
    assert r["motores"].sum() == pytest.approx(0.0)


def test_categorias_suman_el_consumo_medido(variables, etl_out):
    d = des.desagregar(variables, etl_out["consumos"])
    assert d["id_service"].nunique() == len(variables)
    assert (d["kwh_mes"] >= -1e-9).all()
    assert np.allclose(d.groupby("id_service")["fraccion"].sum(), 1.0)
    assert (d["kwh_mes_min"] <= d["kwh_mes"] + 1e-9).all()
    assert (d["kwh_mes"] <= d["kwh_mes_max"] + 1e-9).all()
