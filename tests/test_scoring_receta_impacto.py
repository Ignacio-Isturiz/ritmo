"""Scoring (sección 8), receta e impacto (sección 9)."""
import numpy as np
import pandas as pd
import pytest

from pipeline import impact, recommend, scoring
from pipeline import supuestos as S


# ------------------------------------------------------------------ ICE
def test_pesos_suman_uno_y_tienen_justificacion():
    assert np.isclose(sum(scoring.PESOS.values()), 1)
    assert set(scoring.PESOS) == set(scoring.JUSTIFICACION)


def test_ice_rango_y_monotonia():
    s = pd.DataFrame({k: [0.0, 50.0, 100.0] for k in scoring.PESOS}, index=["a", "b", "c"])
    i = scoring.ice(s)
    assert i.tolist() == [0.0, 50.0, 100.0]
    s.loc["b", "permanente"] = np.nan                     # falta un subíndice: renormaliza
    assert scoring.ice(s)["b"] == 50.0


def test_rango_invertido():
    r = scoring._rango_invertido(pd.Series([1.0, 2.0, 3.0]))
    assert r.tolist() == [100.0, 50.0, 0.0]


def test_bandas():
    assert [scoring.banda(x) for x in [10, 45, 75]] == ["atención", "medio", "bueno"]


# ------------------------------------------------------------------ receta
PORT = pd.DataFrame({"codigo": ["EFICIENCIA", "SOLAR", "SOLAR_COMUNITARIA", "SOLAR_BATERIAS",
                                "EPM_A_TU_PUERTA", "PREPAGO"], "producto": list("abcdef")})


def _v(h="H01", autogen=False, kwh=5.0):
    return pd.DataFrame({"id_service": [h], "senal_autogeneracion": [autogen], "kwh_dia": [kwh],
                         "inyeccion_kwh_dia": [1.0 if autogen else 0.0]})


def _p(h, **conf):
    return pd.DataFrame([{"id_service": h, "pista": k, "confianza": c, "evidencia": f"ev {k}"} for k, c in conf.items()])


def test_receta_puede_ser_ninguna():
    r = recommend.receta(_v(), _p("H01", carga_permanente="sin evidencia"), pd.Series({"H01": 0.01}), 0.5, PORT)
    assert r.empty


def test_receta_max_tres_y_solo_portafolio():
    p = _p("H01", carga_permanente="alta", componente_reactiva="alta", consumo_diurno="alta", uso_en_punta="alta")
    r = recommend.receta(_v(kwh=10), p, pd.Series({"H01": 0.9}), 0.2, PORT)
    assert len(r) == 3 and set(r["codigo"]) <= set(PORT["codigo"])
    assert r["prioridad"].tolist() == [1, 2, 3]


def test_receta_autogeneracion_no_recibe_solar():
    p = _p("H01", autogeneracion="alta", uso_en_punta="alta")
    r = recommend.receta(_v(autogen=True), p, pd.Series({"H01": 0.0}), 0.5, PORT)
    assert "SOLAR" not in set(r["codigo"]) and "SOLAR_BATERIAS" in set(r["codigo"])


def test_receta_real(variables, pistas, etl_out):
    prob = pd.Series(0.1, index=variables["id_service"])
    r = recommend.receta(variables, pistas, prob, 0.5, etl_out["portafolio"])
    assert r.groupby("id_service").size().max() <= 3
    assert set(r["codigo"]) <= set(etl_out["portafolio"]["codigo"])
    assert not r["evidencia"].str.contains(r"\$").any()   # sin precios inventados


# ------------------------------------------------------------------ impacto
def _matriz():
    idx = pd.date_range("2026-01-01", periods=48, freq="h")
    return pd.DataFrame({"H01": 1.0, "H02": 0.5}, index=idx)


def _vv():
    return pd.DataFrame({"id_service": ["H01", "H02"], "minimo_diario_kw": [0.2, 0.1], "kwh_dia": [24.0, 12.0],
                         "kwh_punta_dia": [3.0, 1.5], "tarifa_kwh": [800.0, 800.0]})


def _usos():
    return pd.DataFrame({"id_service": ["H01", "H02"], "categoria": "base", "kwh_mes": [144.0, 72.0],
                         "kwh_mes_punta": [18.0, 9.0]})  # 0,2 y 0,1 kW


def test_mover_no_cambia_energia_y_ahorrar_si():
    rec = pd.DataFrame({"id_service": ["H01", "H02"], "codigo": ["SOLAR_COMUNITARIA", "EFICIENCIA"]})
    r = impact.simular(_matriz(), _usos(), rec, "medio", [18, 19, 20])
    assert abs(r["energia_cambia_al_mover_kwh"]) < 1e-9
    assert r["movido_kwh_ano"] > 0 and r["ahorro_base_kwh_ano"] > 0
    esperado_ef = 0.3 * S.valor("reduccion_carga_permanente") * S.valor("adopcion") * 48 * 365 / 2
    assert np.isclose(r["ahorro_base_kwh_ano"], esperado_ef)


def test_plan_nino_usa_el_nilm_y_baja_el_riesgo():
    rec = pd.DataFrame({"id_service": [], "codigo": []})
    plan = impact.plan_nino(_vv(), _usos(), rec)
    red, cond = S.valor("reduccion_carga_permanente", "bajo"), S.valor("ahorro_conducta_nino")
    assert np.isclose(plan["ahorro_total_kwh_mes"].iloc[0], 144 * red + (720 - 144) * cond)
    sin, con = plan["alza_sin_plan_pesos_mes"], plan["alza_con_plan_pesos_mes"]
    ra = pd.DataFrame({"id_service": ["H01", "H02"], "escenario_alza": "medio", "factura_ref": 100000.0,
                       "mayor_pagada_a_tiempo": [100000 + (sin[0] + con[0]) / 2, 10**9]})
    r = impact.riesgo_con_plan(plan, ra)
    assert r["en_riesgo_sin_plan"].tolist() == [True, False]
    assert r["en_riesgo_con_plan"].tolist() == [False, False]


def test_demanda_simultanea_no_suma_picos_individuales():
    idx = pd.date_range("2026-01-01 18:00", periods=2, freq="h")
    m = pd.DataFrame({"A": [2.0, 0.0], "B": [0.0, 2.0]}, index=idx)
    d = impact.demanda_punta(m.sum(axis=1), [18, 19])
    assert d["max_total_kw"] == 2.0                        # suma de picos individuales sería 4


def test_supuestos_en_un_solo_lugar_y_marcados():
    t = S.tabla()
    assert (t["estado"] == S.ESTADO).all()
    assert {"horas_punta", "alza_tarifa", "adopcion", "reduccion_carga_permanente",
            "desplazamiento_punta"} <= set(t["supuesto"])


def test_riesgo_alza_crece_con_el_alza(variables, etl_out):
    prob = pd.Series(0.0, index=variables["id_service"])
    ra = impact.riesgo_alza(variables, etl_out["facturas"], prob, 0.5)
    n = ra.groupby("alza")["en_riesgo"].sum().sort_index()
    assert n.is_monotonic_increasing
    assert not ra["riesgo_agravado"].any()                 # prob 0: nadie agravado
