"""Variables (sección 4): ventana común, consumo permanente y variables de factura sin fugas."""
import numpy as np
import pandas as pd

from pipeline import features as F
from pipeline.etl import historial_conocido


def test_gmm_encuentra_nivel_permanente_sintetico():
    rng = np.random.default_rng(0)
    base = np.full(2000, 0.10) + rng.normal(0, 0.005, 2000)          # siempre encendido ~0,10 kW
    picos = rng.uniform(0.3, 1.5, 1000)                               # uso variable encima
    r = F.consumo_permanente_gmm(pd.Series(np.concatenate([base, base[:1000] + picos])))
    assert abs(r["consumo_permanente_kw"] - 0.10) < 0.02
    assert r["gmm_peso_base"] >= F.PESO_MIN_BASE


def test_gmm_ignora_componente_pequena_de_ceros():
    rng = np.random.default_rng(1)
    s = pd.Series(np.concatenate([np.zeros(50), 0.2 + rng.normal(0, 0.01, 3000)]))
    assert F.consumo_permanente_gmm(s)["consumo_permanente_kw"] > 0.15


def test_ventana_comun_y_variables_hogar(variables, etl_out):
    v = variables
    assert len(v) == 22 and v["id_service"].is_unique
    ini, fin = v.attrs["ventana_ini"], v.attrs["ventana_fin"]
    c = etl_out["consumos"]
    assert (c[~c["sin_dato"]].groupby("id_service")["date"].min() < ini).all()
    fr = v[["frac_madrugada", "frac_manana", "frac_tarde", "frac_noche"]].sum(axis=1)
    assert np.allclose(fr, 1, atol=1e-6)
    assert v["frac_permanente"].between(0, 1).all()
    assert v.loc[v["senal_autogeneracion"], "consumo_permanente_kw"].gt(0).all()  # H15 por madrugada


def test_permanente_gmm_coincide_con_regla_simple(variables):
    from scipy.stats import spearmanr
    v = variables[~variables["senal_autogeneracion"]]
    assert spearmanr(v["consumo_permanente_kw"], v["minimo_diario_kw"])[0] > 0.7


def test_variables_factura_una_fila_por_factura(vf, etl_out):
    assert len(vf) == len(etl_out["facturas"]) and vf["bill_key"].is_unique
    assert set(F.FEATURES_MORA) <= set(vf.columns)


def test_variables_factura_sin_fuga(vf, etl_out):
    """Recalcula a mano para 30 facturas: lo que la variable cuenta debe estar en lo conocido a su fecha."""
    f = etl_out["facturas"]
    for _, r in vf.sample(30, random_state=0).iterrows():
        h = historial_conocido(f[f["id_service"] == r["id_service"]], r["date"])
        assert r["n_etiquetas_conocidas"] == h["mora"].notna().sum()
        assert (h.loc[h["mora"].notna(), "fecha_etiqueta"] < r["date"]).all()
        venc = h[h["date_expiration"] < r["date"]]
        assert r["n_vencidas_sin_pago"] == venc["date_payment"].isna().sum()
