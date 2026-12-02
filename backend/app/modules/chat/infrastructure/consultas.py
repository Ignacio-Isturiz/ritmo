"""Base DuckDB en memoria para las preguntas libres: solo SELECT, sin archivos ni red."""
import math
import threading
from datetime import date, datetime
from decimal import Decimal

import duckdb
import pandas as pd

MAX_SEGUNDOS = 15


class ConsultaInvalida(ValueError):
    pass


def _valor(x):
    if isinstance(x, float):
        return None if math.isnan(x) or math.isinf(x) else round(x, 6)
    if isinstance(x, Decimal):
        return float(x)
    if isinstance(x, datetime):
        return x.isoformat(sep=" ")
    if isinstance(x, date):
        return x.isoformat()
    if x is None or isinstance(x, bool | int | str):
        return x
    return str(x)


class Base:
    def __init__(self, tablas: dict[str, pd.DataFrame]):
        self._con = duckdb.connect(":memory:")
        self._candado = threading.Lock()
        for nombre, df in tablas.items():
            self._con.register("_origen", df)
            self._con.execute(f'CREATE TABLE "{nombre}" AS SELECT * FROM _origen')
            self._con.unregister("_origen")
        self._con.execute("SET memory_limit='1GB'")
        self._con.execute("SET enable_external_access=false")
        self._con.execute("SET lock_configuration=true")

    def esquema(self) -> str:
        lineas = []
        with self._candado:
            for (tabla,) in self._con.execute("SHOW TABLES").fetchall():
                columnas = self._con.execute(f'DESCRIBE "{tabla}"').fetchall()
                filas = self._con.execute(f'SELECT count(*) FROM "{tabla}"').fetchone()[0]
                lineas.append(f"- {tabla} ({filas} filas): " + ", ".join(f"{c[0]} {c[1]}" for c in columnas))
        return "\n".join(lineas)

    def consultar(self, sql: str, limite: int = 200) -> dict:
        with self._candado:
            try:
                sentencias = self._con.extract_statements(sql)
                if len(sentencias) != 1 or sentencias[0].type != duckdb.StatementType.SELECT:
                    raise ConsultaInvalida("Solo se permite una consulta SELECT.")
                reloj = threading.Timer(MAX_SEGUNDOS, self._con.interrupt)
                reloj.start()
                try:
                    cursor = self._con.execute(sentencias[0])
                    columnas = [d[0] for d in cursor.description]
                    filas = cursor.fetchmany(limite + 1)
                finally:
                    reloj.cancel()
            except duckdb.Error as e:
                raise ConsultaInvalida(str(e)) from e
        return {"columnas": columnas, "filas": [[_valor(v) for v in f] for f in filas[:limite]],
                "recortado": len(filas) > limite}
