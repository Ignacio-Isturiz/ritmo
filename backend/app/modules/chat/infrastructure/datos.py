"""Tablas que puede consultar el chat, armadas por rol.

El límite de rol se aplica AQUÍ, por construcción: la base del cliente solo contiene las filas
de su hogar y una lista blanca de columnas (sin mora). Lo que no está en la base no se puede
preguntar, aunque la pregunta o el modelo lo intenten. `id_account` nunca se carga.
"""
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import duckdb
import pandas as pd
from pipeline import features, nilm
from pipeline.scoring import PESOS, banda, ice

from app.core.config import Settings
from app.core.errors import DatosNoDisponibles

PRODUCTOS_SOLO_EPM = {"PREPAGO"}  # su evidencia es la probabilidad de mora
MIN_SIMILARES = 3  # con menos hogares, un promedio dejaría ver los datos de un vecino

# Lista blanca del cliente: si los datos crecen, nada nuevo se filtra por error.
COLUMNAS_CLIENTE = {
    "hogares": ["id_service", "segmento", "kwh_dia", "minimo_diario_kw", "consumo_permanente_kw",
                "frac_permanente", "kwh_permanente_dia", "frac_punta", "kwh_punta_dia", "ratio_reactiva",
                "tarifa_kwh", "autogeneracion", "inyeccion_kwh_dia", "sub_permanente", "sub_punta",
                "sub_intensidad", "sub_reactiva", "kwh_mes", "base_kwh_mes", "ahorro_base_kwh_mes",
                "ahorro_resto_kwh_mes", "ahorro_total_kwh_mes", "ahorro_pesos_mes",
                "movible_fuera_punta_kwh_mes", "alza_sin_plan_pesos_mes", "alza_con_plan_pesos_mes",
                "ritmo_dia", "ritmo_dia_mitad1", "ritmo_dia_mitad2", "perfil_ritmo", "cambio_ritmo"],
    "facturas": ["bill_key", "id_service", "date", "date_expiration", "date_payment", "state_foto_final",
                 "payment_value"],
}


@dataclass(frozen=True)
class Fuentes:
    tablas: dict[str, pd.DataFrame]
    variables_factura: pd.DataFrame
    config_mora: dict


def _leer_parquet(ruta: Path) -> pd.DataFrame:
    """Lee con DuckDB (ya lo usa el chat): evita pyarrow, que pesa demasiado para desplegar."""
    with duckdb.connect() as con:
        df = con.execute("SELECT * FROM read_parquet(?)", [str(ruta)]).df()
    # Los enteros con vacíos quedan como float con NaN, igual que en el notebook.
    for col in df.columns:
        if isinstance(df[col].dtype, pd.core.arrays.integer.IntegerDtype):
            df[col] = df[col].astype("float64" if df[col].hasnans else "int64")
    return df


def _leer(ruta: Path) -> pd.DataFrame:
    if not ruta.exists():
        raise DatosNoDisponibles(f"No existe {ruta.name}: ejecuta el notebook para generar los datos.")
    if ruta.suffix == ".parquet":
        return _leer_parquet(ruta)
    return pd.read_csv(ruta, encoding="utf-8-sig", dtype={"id_service": "str"})


@lru_cache(maxsize=2)
def _cargar(data_dir: Path, outputs_dir: Path, models_dir: Path) -> Fuentes:
    interim, processed = data_dir / "interim", data_dir / "processed"
    variables = _leer(processed / "variables_hogar.parquet")
    consumos = _leer(interim / "consumos.parquet")
    # La ventana común no se guarda en el parquet: se recalcula igual que en el notebook.
    variables.attrs["ventana_ini"], variables.attrs["ventana_fin"] = features.ventana_comun(consumos)
    ice_t = _leer(outputs_dir / "tabla_ice.csv")
    plan = _leer(outputs_dir / "plan_nino.csv")

    nuevas = [c for c in variables.columns if c not in ice_t.columns]
    hogares = ice_t.merge(variables[["id_service", *nuevas]], on="id_service", how="left")
    hogares = hogares.merge(plan[["id_service", *[c for c in plan.columns if c not in hogares.columns]]],
                            on="id_service", how="left")

    config = models_dir / "mora_config.json"
    if not config.exists():
        raise DatosNoDisponibles("No existe mora_config.json: ejecuta el notebook.")
    tablas = {
        "hogares": hogares,
        "consumos": consumos,
        "facturas": _leer(interim / "facturas.parquet").drop(columns=["id_account"]),
        "conceptos": _leer(interim / "facturas_conceptos.parquet"),
        "pagos_plataforma": _leer(interim / "pagos_plataforma.parquet"),
        "pistas": nilm.pistas(variables, consumos),
        "receta": _leer(outputs_dir / "receta.csv"),
        "riesgo_alza": _leer(outputs_dir / "riesgo_alza.csv"),
        "impacto_escenarios": _leer(outputs_dir / "impacto_escenarios.csv"),
        "ritmos_curvas": _leer(outputs_dir / "ritmos_curvas.csv"),
        "usos": _leer(outputs_dir / "desagregacion.csv"),
        "nino_resumen": _leer(outputs_dir / "nino_resumen.csv"),
        "portafolio": _leer(interim / "portafolio.parquet"),
    }
    return Fuentes(tablas, _leer(processed / "variables_factura.parquet"),
                   json.loads(config.read_text(encoding="utf-8")))


def cargar(settings: Settings) -> Fuentes:
    return _cargar(settings.data_dir, settings.outputs_dir, settings.models_dir)


def ids_hogares(f: Fuentes) -> list[str]:
    return sorted(f.tablas["hogares"]["id_service"])


def tablas_cliente(f: Fuentes, hogar: str) -> dict[str, pd.DataFrame]:
    t = f.tablas

    def propio(nombre: str) -> pd.DataFrame:
        df = t[nombre]
        df = df[df["id_service"] == hogar]
        return df[COLUMNAS_CLIENTE[nombre]] if nombre in COLUMNAS_CLIENTE else df

    mio = propio("hogares").copy()
    # Nota del cliente: el ICE sin el subíndice de pago (que es 1 − probabilidad de mora).
    pesos = {k: v for k, v in PESOS.items() if k != "pago"}
    partes = mio.rename(columns=lambda c: c.removeprefix("sub_"))[list(pesos)]
    mio["nota_energia"] = ice(partes, pesos).to_numpy()
    mio["banda"] = mio["nota_energia"].map(banda)

    facturas = propio("facturas")
    conceptos = t["conceptos"]
    conceptos = conceptos[conceptos["bill_key"].isin(set(facturas["bill_key"]))].copy()
    conceptos.loc[conceptos["concept"].str.contains("mora", case=False, na=False), "concept"] = "Otros cargos"

    todos = t["hogares"]
    segmento = mio["segmento"].iloc[0]
    parecidos = todos[(todos["segmento"] == segmento) & (todos["id_service"] != hogar)]
    grupo = "mismo segmento"
    if len(parecidos) < MIN_SIMILARES:
        parecidos, grupo = todos[todos["id_service"] != hogar], "todos los demás hogares"
    c = t["consumos"][t["consumos"]["id_service"].isin(set(parecidos["id_service"]))]
    similares = c.groupby(c["date"].dt.hour)["cons"].mean().rename_axis("hora").reset_index(name="kwh_medio")
    similares["grupo"] = grupo
    similares["hogares_en_el_grupo"] = len(parecidos)

    receta = propio("receta")
    portafolio = t["portafolio"]
    return {
        "hogares": mio,
        "consumos": propio("consumos"),
        "facturas": facturas,
        "conceptos": conceptos,
        "pistas": propio("pistas"),
        "usos": propio("usos"),
        "receta": receta[~receta["codigo"].isin(PRODUCTOS_SOLO_EPM)],
        "similares_por_hora": similares,
        "ritmos_curvas": t["ritmos_curvas"],
        "portafolio": portafolio[~portafolio["codigo"].isin(PRODUCTOS_SOLO_EPM)],
    }
