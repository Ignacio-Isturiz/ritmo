"""Pruebas del diagnóstico de calidad con datos sintéticos pequeños."""
import pandas as pd

from pipeline import quality as q


def _consumos(horas, servicio="H01", inicio="2025-01-01 00:00", **cols):
    fechas = pd.date_range(inicio, periods=horas, freq="h")
    base = {"id_service": servicio, "date": fechas.strftime("%Y-%m-%d %H:%M:%S"),
            "cons": 0.2, "injec": 0.0, "reactive_in": 0.0, "reactive_in_ex": 0.0,
            "reactive_cap": 0.0, "reactive_ex": 0.0, "ia": 1.0, "ib": 1.0, "ic": 0,
            "va": 120, "vb": 120, "vc": 0}
    base.update(cols)
    return pd.DataFrame(base)


def test_cobertura_detecta_hueco_y_ceros_iniciales():
    c = _consumos(10)
    c.loc[:2, ["cons", "va", "vb"]] = 0          # 3 horas todo cero al inicio
    c = c.drop(index=6)                          # 1 hora faltante
    t = q.cobertura_consumo(c).iloc[0]
    assert t["esperadas"] == 10 and t["presentes"] == 9 and t["faltantes"] == 1
    assert t["h_todo_cero"] == 3 and t["h_cero_inicio_serie"] == 3


def test_rachas_se_cortan_en_huecos_y_entre_hogares():
    a = _consumos(4, "H01", cons=0.0)
    b = _consumos(4, "H02", cons=0.0)
    c = q._consumos_con_fecha(pd.concat([a.drop(index=2), b]))
    r = q.rachas(c, c["cons"] == 0)
    assert sorted(r["horas"].tolist()) == [1, 2, 4]


def _tablas_cruce():
    cuentas = pd.DataFrame({"id_account": ["C01", "C02"], "account_category": "Natural",
                            "id_service": ["H01", "H02"]})
    facturas = pd.DataFrame({
        "id_service": ["H01", "H01", "H02"], "id_account": ["C01", "C01", "C02"],
        "date": ["2025-01-05", "2025-02-05", "2025-01-06"],
        "date_expiration": ["2025-01-12", "2025-02-12", "2025-01-13"],
        "date_payment": [None, "2025-02-10", "2025-01-10"],
        "state": ["Pendiente", "Pagada", "Pagada"], "payment_value": [10.0, 20.0, 30.0],
        "concepts": "[]", "platform_payments": None,
    })
    fecha_pago = pd.DataFrame({"id_bill": ["F1", "F2", "F3"], "id_service": ["H01", "H02", "H01"]})
    dias_mora = pd.DataFrame({"id_bill": ["F1"], "due_date": ["2025-01-12"], "days": [20]})
    consumos = pd.concat([_consumos(2, "H01"), _consumos(2, "H02")])
    return {"cuentas": cuentas, "facturas": facturas, "fecha_pago": fecha_pago,
            "dias_mora": dias_mora, "consumos": consumos}


def test_cruce_mora_por_id_bill_y_vencimiento():
    chequeos, mora = q.cruces(_tablas_cruce())
    assert chequeos["ok"].all(), chequeos[~chequeos["ok"]]
    assert len(mora) == 1 and mora.iloc[0]["state"] == "Pendiente"


def test_cruce_detecta_cuenta_que_no_coincide():
    t = _tablas_cruce()
    t["facturas"].loc[2, "id_account"] = "C99"
    chequeos, _ = q.cruces(t)
    fila = chequeos.set_index("chequeo").loc["facturas.id_account coincide con cuentas"]
    assert not fila["ok"]


def test_cruce_detecta_mora_sin_factura():
    t = _tablas_cruce()
    t["dias_mora"].loc[0, "due_date"] = "2030-01-01"
    chequeos, _ = q.cruces(t)
    assert not chequeos.set_index("chequeo").filter(like="dias_mora -> fecha_pago", axis=0)["ok"].iloc[0]


def test_fecha_corte():
    dm = pd.DataFrame({"id_bill": ["F1", "F2"], "due_date": ["2025-01-01", "2025-01-11"], "days": [20, 10]})
    vc = q.fecha_corte(dm)
    assert len(vc) == 1 and vc.index[0] == pd.Timestamp("2025-01-21")


def test_concepts_triplicado_y_cuadre():
    item = "{'concept': 'Energía activa', 'quantity': 1, 'unit_value': 100, 'total': 100, 'asic_code': 'X'}"
    f = pd.DataFrame({
        "id_service": ["H01", "H01"], "id_account": "C01",
        "date": ["2025-01-05", "2025-02-05"], "date_expiration": ["2025-01-12", "2025-02-12"],
        "date_payment": None, "state": "Pagada", "payment_value": [100.0, 150.0],
        "concepts": [f"[{item}, {item}, {item}]", f"[{item}]"], "platform_payments": None,
    })
    r = q.revision_concepts(f)
    assert r["triplicado"].tolist() == [True, False]
    assert r["suma_sin_repetir"].tolist() == [100, 100]
    assert r["cuadre"].astype(str).tolist() == ["<= 1 peso", "> 10 pesos"]


def test_a_markdown():
    md = q.a_markdown(pd.DataFrame({"a": [1.5], "b": ["x|y"]}))
    assert md.splitlines()[0] == "| a | b |" and "x\\|y" in md
