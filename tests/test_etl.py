"""Pruebas del ETL: reglas con datos sintéticos, cruces y fugas de información."""
import hashlib

import numpy as np
import pandas as pd
import pytest

from pipeline import etl
from pipeline.config import DATA_RAW, RAW_FILES
from pipeline.load import load_all

CORTE = pd.Timestamp("2026-09-14")


# ------------------------------------------------------------ utilidades
def _consumos(horas, servicio="H01", inicio="2026-01-01 00:00", **cols):
    fechas = pd.date_range(inicio, periods=horas, freq="h")
    base = {"id_service": servicio, "date": fechas.strftime("%Y-%m-%d %H:%M:%S"),
            "cons": 0.2, "injec": 0.0, "reactive_in": 0.0, "reactive_in_ex": 0.0,
            "reactive_cap": 0.0, "reactive_ex": 0.0, "ia": 1.0, "ib": 1.0, "ic": 0,
            "va": 120, "vb": 120, "vc": 0}
    base.update(cols)
    return pd.DataFrame(base)


def _facturas_etiqueta(filas):
    """filas: (vencimiento, pago, valor, estado, en_dias_mora)."""
    f = pd.DataFrame(filas, columns=["date_expiration", "date_payment", "payment_value",
                                     "state_foto_final", "en_dias_mora"])
    f["id_service"] = "H01"
    f["date_expiration"] = pd.to_datetime(f["date_expiration"])
    f["date_payment"] = pd.to_datetime(f["date_payment"])
    return f


# ------------------------------------------------------------------- R1 / R2
def test_r1_toma_primer_tercio_solo_si_bloques_identicos():
    a = "{'concept': 'A', 'quantity': 1, 'unit_value': 10, 'total': 10, 'asic_code': 'X'}"
    b = "{'concept': 'B', 'quantity': 1, 'unit_value': 5, 'total': 5, 'asic_code': 'X'}"
    f = pd.DataFrame({
        "id_service": ["H01", "H01"], "id_account": "C01",
        "date": ["2026-01-05", "2026-02-05"], "date_expiration": ["2026-01-12", "2026-02-12"],
        "date_payment": None, "state": "Pagada", "payment_value": [10.0, 50.0],
        "concepts": [f"[{a}, {a}, {a}]", f"[{a}, {a}, {b}]"], "platform_payments": None})
    reg = etl.Registro()
    out, conceptos = etl.parsear_facturas(f, reg)
    assert out["concepts_bloques_identicos"].tolist() == [True, False]
    assert out["n_conceptos"].tolist() == [1, 3]          # la no idéntica se conserva completa
    out = etl.cuadre_conceptos(out, conceptos, reg)
    assert out["suma_conceptos"].tolist() == [10, 25]
    assert out["no_cuadra_conceptos"].tolist() == [False, True]


# ---------------------------------------------------------------- R3 a R6
def test_r3_sin_dato_solo_si_todo_es_cero():
    c = _consumos(4)
    c.loc[0, ["cons", "injec", "ia", "ib", "va", "vb"]] = 0          # todo en 0 -> sin dato
    c.loc[1, ["cons", "ia", "ib"]] = 0                                # hay tensión -> no
    c.loc[2, ["cons", "injec", "ia", "ib", "va"]] = 0                 # vb > 0 -> no
    out, _ = etl.limpiar_consumos(c, etl.Registro())
    assert out["sin_dato"].tolist() == [True, False, False, False]
    assert np.isnan(out.loc[0, "cons"]) and out.loc[1, "cons"] == 0  # el 0 real se conserva


def _r4():
    una = _consumos(4, "H01", vb=0, ib=0.0, injec=0.1, reactive_in=0.05)   # una fase: vb=0 e ib=0 normales
    una.loc[1, ["va", "ia"]] = 0                                      # energía sin tensión -> falla total
    dos = _consumos(4, "H02", injec=0.1, reactive_in=0.05)
    dos.loc[0, ["va", "vb", "ia", "ib"]] = 0                          # energía sin tensión -> falla total
    dos.loc[1, ["va", "ia", "cons", "injec"]] = 0                     # va=0 sin energía ni corriente: sin evidencia
    dos.loc[2, "va"] = 0                                              # fase A con corriente y sin tensión
    out, hog = etl.limpiar_consumos(pd.concat([una, dos]), etl.Registro())
    return out.set_index(["id_service", out.groupby("id_service").cumcount()]), hog


def test_r4_tipo_conexion_y_marcas():
    out, hog = _r4()
    assert hog.set_index("id_service")["tipo_conexion"].to_dict() == {"H01": "una fase", "H02": "dos fases"}
    assert out.loc["H01", "falla_lectura"].tolist() == [False, True, False, False]
    assert out.loc["H02", "falla_lectura"].tolist() == [True, False, True, False]


def test_r4_falla_total_vacia_tensiones_y_corrientes_conserva_energias():
    out, _ = _r4()
    fila = out.loc[("H02", 0)]
    assert fila[["va", "vb", "ia", "ib"]].isna().all()
    assert fila["cons"] == 0.2 and fila["injec"] == 0.1 and fila["reactive_in"] == 0.05


def test_r4_respeta_vb_ib_cero_en_una_fase():
    out, _ = _r4()
    h1 = out.loc["H01"]
    assert (h1["vb"] == 0).all() and (h1["ib"] == 0).all()           # nunca se vacían
    assert np.isnan(h1.loc[1, "va"]) and np.isnan(h1.loc[1, "ia"])    # la fase que existe sí
    assert h1.loc[1, "cons"] == 0.2


def test_r4_falla_de_fase_solo_vacia_esa_tension():
    out, _ = _r4()
    fila = out.loc[("H02", 2)]
    assert np.isnan(fila["va"]) and fila["ia"] == 1.0 and fila["vb"] == 120 and fila["ib"] == 1.0


def test_r4_sin_evidencia_no_toca_nada():
    out, _ = _r4()
    fila = out.loc[("H02", 1)]
    assert fila["va"] == 0 and fila["ia"] == 0 and fila["cons"] == 0


def test_r5_caida_consumo_marca_sin_cambiar_y_exige_dias_seguidos():
    c = _consumos(24 * 20)
    dia = pd.to_datetime(c["date"]).dt.day
    c.loc[dia.isin([5, 6, 7]), "cons"] = 0.0                          # 3 días -> caída
    c.loc[dia.isin([12, 13]), "cons"] = 0.0                           # 2 días -> no
    out, _ = etl.limpiar_consumos(c, etl.Registro())
    marcados = sorted(pd.to_datetime(out.loc[out["caida_consumo"], "date"]).dt.day.unique())
    assert marcados == [5, 6, 7]
    assert (out.loc[out["caida_consumo"], "cons"] == 0).all()        # los ceros se conservan


def test_r6_senal_autogeneracion():
    c = pd.concat([_consumos(48, "H01", injec=0.3), _consumos(48, "H02")])
    _, hog = etl.limpiar_consumos(c, etl.Registro())
    assert hog.set_index("id_service")["senal_autogeneracion"].to_dict() == {"H01": True, "H02": False}


def test_r11_quita_constantes():
    out, _ = etl.limpiar_consumos(_consumos(5), etl.Registro())
    assert "ic" not in out and "vc" not in out and "cons" in out


# ---------------------------------------------------------------- R7 a R9
def test_r7_r8_r9_etiqueta():
    f = _facturas_etiqueta([
        ("2026-01-10", "2026-02-09", 100, "Pagada", False),     # día 30 -> a tiempo
        ("2026-01-10", "2026-02-10", 100, "Pagada", False),     # día 31 -> mora
        ("2026-01-10", None, 100, "Pendiente", False),          # sin pago -> mora
        ("2026-08-20", "2026-08-21", 100, "Pagada", False),     # plazo abierto al corte -> sin etiqueta
        ("2026-01-10", None, 100, "Cancelada", False),          # cancelada -> excluida
        ("2026-01-10", None, 0, "Pendiente", False),            # valor 0 -> excluida
        ("2026-01-10", "2026-01-15", 100, "Pendiente", True),   # dias_mora con pago a tiempo
        ("2026-08-10", "2026-09-20", 100, "Pagada", False),     # pago posterior al corte: no se conoce
    ])
    out = etl.etiquetar_mora(f, etl.Registro(), corte=CORTE)
    assert out["mora"].tolist() == [0, 1, 1, pd.NA, pd.NA, pd.NA, 0, 1]
    assert out["motivo_exclusion"].tolist()[4:6] == ["cancelada", "valor_0"]
    assert out["conflicto_dias_mora"].tolist() == [False] * 6 + [True, False]
    assert out["conflicto_cambia_etiqueta"].tolist()[6]


def test_sensibilidad_reporta_escenarios():
    f = _facturas_etiqueta([("2026-01-10", None, 100, "Cancelada", False),
                            ("2026-01-10", "2026-02-09", 100, "Pagada", False)])
    out = etl.etiquetar_mora(f, etl.Registro(), corte=CORTE)
    s = etl.sensibilidad_etiqueta(out, corte=CORTE).set_index("escenario")
    assert s.loc["Base (R7 + R8)", "facturas"] == 1
    assert s.loc["Incluir canceladas", "mora"] == 1
    assert s.loc["Pagar justo el día 30 cuenta como mora", "mora"] == 1


# ------------------------------------------------------------ R12: fugas
def _facturas_historial():
    f = _facturas_etiqueta([
        ("2026-01-10", "2026-01-08", 100, "Pagada", False),
        ("2026-02-10", "2026-03-30", 100, "Pagada", True),
        ("2026-03-10", None, 100, "Pendiente", True),
    ])
    f["date"] = f["date_expiration"] - pd.Timedelta(days=7)
    f["dias_mora_foto"] = [np.nan, 10, 5]
    f["id_bill"] = pd.Series([pd.NA, "F2", "F3"], dtype="string")
    return etl.etiquetar_mora(f, etl.Registro(), corte=CORTE)


def test_r12_historial_no_ve_el_futuro():
    f = _facturas_historial()
    h = etl.historial_conocido(f, "2026-03-03")                       # emisión de la 3.a factura
    assert len(h) == 2                                                # la propia factura no entra
    assert "state_foto_final" not in h
    assert h["date_payment"].isna().tolist() == [False, True]         # el pago del 30-mar no se conoce
    # 1.a: plazo cerró el 9-feb -> se conoce; 2.a: cierra el 12-mar -> aún no
    assert h["mora"].isna().tolist() == [False, True]
    assert not h["en_dias_mora"].any() and h["dias_mora_foto"].isna().all()


def test_r12_antes_del_cierre_no_ve_etiqueta():
    f = _facturas_historial()
    h = etl.historial_conocido(f, "2026-02-09")                       # el plazo cierra ese mismo día
    assert h["mora"].isna().all()
    h = etl.historial_conocido(f, "2026-02-10")
    assert h["mora"].tolist()[0] == 0


# ------------------------------------------------------ datos reales
pytestmark_real = pytest.mark.skipif(not DATA_RAW.exists(), reason="data/raw no disponible")


@pytest.fixture(scope="module")
def real(tmp_path_factory):
    antes = {s["file"]: hashlib.md5((DATA_RAW / s["file"]).read_bytes()).hexdigest() for s in RAW_FILES.values()}
    salida = tmp_path_factory.mktemp("interim")
    out = etl.ejecutar_etl(load_all(), salida=salida)
    despues = {s["file"]: hashlib.md5((DATA_RAW / s["file"]).read_bytes()).hexdigest() for s in RAW_FILES.values()}
    return out, salida, antes, despues


@pytestmark_real
def test_real_no_modifica_crudos_y_guarda_salidas(real):
    out, salida, antes, despues = real
    assert antes == despues
    for nombre in ["consumos", "facturas", "facturas_conceptos", "pagos_plataforma", "hogares", "registro"]:
        assert (salida / f"{nombre}.parquet").exists()


@pytestmark_real
def test_real_no_borra_filas_y_una_fila_por_factura(real):
    out, *_ = real
    crudos = load_all()
    assert len(out["consumos"]) == len(crudos["consumos"])
    assert len(out["facturas"]) == len(crudos["facturas"]) and out["facturas"]["bill_key"].is_unique
    assert out["hogares"]["id_service"].nunique() == 22


@pytestmark_real
def test_real_cruce_dias_mora(real):
    f = real[0]["facturas"]
    assert f["en_dias_mora"].sum() == 32 and f["id_bill"].notna().sum() == 32
    assert (f.loc[f["en_dias_mora"], "state_foto_final"] == "Pendiente").all()


@pytestmark_real
def test_real_falla_lectura(real):
    c = real[0]["consumos"]
    fl = c[c["falla_lectura"]]
    assert fl["cons"].notna().all() and fl["injec"].notna().all()     # energías se conservan
    assert fl["va"].isna().all() and fl["ia"].isna().all()
    una = c["tipo_conexion"].eq("una fase") & ~c["sin_dato"]
    assert (c.loc[una, "vb"] == 0).all() and (c.loc[una, "ib"] == 0).all()
    assert c.loc[~c["falla_lectura"] & ~c["sin_dato"], ["va", "vb", "ia", "ib"]].notna().all().all()


@pytestmark_real
def test_real_pago_dia_30_es_a_tiempo(real):
    f = real[0]["facturas"]
    dia30 = f[f["mora"].notna() & (f["date_payment"] == f["fecha_etiqueta"])]
    assert len(dia30) == 2 and (dia30["mora"] == 0).all()


@pytestmark_real
def test_real_canceladas_fuera_de_etiqueta(real):
    f = real[0]["facturas"]
    canc = f[f["state_foto_final"] == "Cancelada"]
    assert len(canc) == 27 and canc["mora"].isna().all() and (canc["motivo_exclusion"] == "cancelada").all()


@pytestmark_real
def test_real_etiqueta_consistente(real):
    f = real[0]["facturas"]
    et = f[f["mora"].notna()]
    assert (et["fecha_etiqueta"] <= CORTE).all()
    assert not et["state_foto_final"].eq("Cancelada").any() and not et["payment_value"].eq(0).any()
    # Regresión: valor obtenido con las reglas aprobadas (ver notebook, sección 2).
    assert (len(et), int(et["mora"].sum())) == (273, 65)


@pytestmark_real
@pytest.mark.parametrize("fecha", ["2025-06-01", "2025-11-13", "2026-03-11", "2026-07-08", "2026-09-14"])
def test_real_historial_sin_fugas(real, fecha):
    fecha = pd.Timestamp(fecha)
    h = etl.historial_conocido(real[0]["facturas"], fecha)
    assert (h["date"] < fecha).all()
    assert (h["date_payment"].dropna() < fecha).all()
    assert (h["fecha_ultimo_pago_plataforma"].dropna() < fecha).all()
    assert (h.loc[h["mora"].notna(), "fecha_etiqueta"] < fecha).all()
    assert "state_foto_final" not in h
    if fecha <= CORTE:
        assert not h["en_dias_mora"].any()
