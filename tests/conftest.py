"""Fixtures compartidas con datos reales (se calculan una vez por sesión de pruebas)."""
import pytest

from pipeline.config import DATA_RAW


@pytest.fixture(scope="session")
def etl_out():
    if not DATA_RAW.exists():
        pytest.skip("data/raw no disponible")
    from pipeline.etl import ejecutar_etl
    from pipeline.load import load_all
    return ejecutar_etl(load_all(), salida=None)


@pytest.fixture(scope="session")
def variables(etl_out):
    from pipeline.features import variables_hogar
    o = etl_out
    return variables_hogar(o["consumos"], o["hogares"], o["facturas"], o["facturas_conceptos"])


@pytest.fixture(scope="session")
def vf(etl_out):
    from pipeline.features import variables_factura
    o = etl_out
    return variables_factura(o["facturas"], o["facturas_conceptos"], o["consumos"])


@pytest.fixture(scope="session")
def pistas(variables, etl_out):
    from pipeline.nilm import pistas as calcular
    return calcular(variables, etl_out["consumos"])
