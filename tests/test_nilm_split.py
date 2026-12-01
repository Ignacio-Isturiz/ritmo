"""NILM (sección 5) y split temporal (sección 6)."""
import pandas as pd

from pipeline import nilm, split

NIVELES = {"alta", "media", "baja", "sin evidencia", "no evaluable", "sin interpretación"}


def test_confianza_regla():
    assert nilm._confianza(False, 1.0) == "sin evidencia"
    assert nilm._confianza(True, 0.8) == "alta"
    assert nilm._confianza(True, 0.6) == "media"
    assert nilm._confianza(True, 0.2) == "baja"


def test_pistas_solo_niveles_validos_y_sin_aparatos(pistas):
    assert set(pistas["confianza"]) <= NIVELES
    prohibidas = ["nevera", "lavadora", "ducha", "aire acondicionado", "televisor", "horno"]
    assert not pistas["evidencia"].str.lower().str.contains("|".join(prohibidas)).any()


def test_autogeneracion_no_evalua_permanente_ni_diurno(pistas, variables):
    h = variables.loc[variables["senal_autogeneracion"], "id_service"]
    p = pistas[pistas["id_service"].isin(h) & pistas["pista"].isin(nilm.NO_EVALUABLE_AUTOGEN)]
    assert (p["confianza"] == "no evaluable").all() and len(p) == 2 * len(h)


def _vf_sintetico():
    fechas = pd.to_datetime(["2025-10-10", "2025-12-10", "2026-02-10", "2026-03-20", "2026-05-10", "2026-09-10"])
    return pd.DataFrame({"bill_key": [f"b{i}" for i in range(6)], "id_service": "H01", "date": fechas,
                         "fecha_etiqueta": fechas + pd.Timedelta(days=38), "mora": [0, 1, 0, 1, 1, None]})


def test_split_bloques_y_hueco():
    d = split.asignar_bloques(_vf_sintetico())
    assert d["bloque"].tolist() == ["train", "hueco_train_val", "val", "val", "test", "sin_etiqueta"]


def test_split_entrenamiento_solo_etiquetas_conocidas_antes():
    d = split.asignar_bloques(_vf_sintetico())
    tr_test = split.entrenamiento_para(d, "test")
    assert (tr_test["fecha_etiqueta"] < split.TEST_INICIO).all()
    assert "b3" not in set(tr_test["bill_key"])          # emitida en marzo, etiqueta conocida en abril


def test_split_real_sin_fuga(vf):
    d = split.asignar_bloques(vf)
    tr, va, te = (d[d["bloque"] == b] for b in ["train", "val", "test"])
    assert tr["fecha_etiqueta"].max() < va["date"].min()
    assert va["date"].max() < te["date"].min()
    assert (split.entrenamiento_para(d, "test")["fecha_etiqueta"] < te["date"].min()).all()
    assert set(tr["bill_key"]).isdisjoint(va["bill_key"]) and set(va["bill_key"]).isdisjoint(te["bill_key"])
    assert len(tr) + len(va) + len(te) + (d["bloque"] == "hueco_train_val").sum() == d["mora"].notna().sum()
