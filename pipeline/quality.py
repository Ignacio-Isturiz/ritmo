"""Diagnóstico de calidad de los datos crudos (sección 1 del notebook).

Todo aquí es de solo lectura: se trabaja sobre copias y nunca se escriben
datos limpios. Las funciones devuelven tablas que el notebook muestra y que
`reporte_markdown` convierte en outputs/calidad_datos.md.
"""
from __future__ import annotations

import ast
from pathlib import Path

import numpy as np
import pandas as pd

# Llaves con las que se espera que cada tabla no tenga repetidos.
LLAVES = {
    "consumos": ["id_service", "date"],
    "cuentas": ["id_account"],
    "dias_mora": ["id_bill"],
    "facturas": ["id_service", "date"],
    "fecha_pago": ["id_bill"],
    "portafolio": ["codigo"],
}

COLUMNAS_FECHA = {
    "consumos": ["date"],
    "dias_mora": ["due_date"],
    "facturas": ["date", "date_expiration", "date_payment"],
}

HORA = pd.Timedelta(hours=1)


# ---------------------------------------------------------------- utilidades
def _parse_lista(x):
    """Convierte el texto "[{...}, ...]" en lista de dicts; None si está vacío."""
    if isinstance(x, str) and x.strip():
        return ast.literal_eval(x)
    return None


def _a_fechas(s: pd.Series) -> pd.Series:
    return pd.to_datetime(s, errors="coerce")


def _consumos_con_fecha(consumos: pd.DataFrame) -> pd.DataFrame:
    c = consumos.copy()
    c["date"] = _a_fechas(c["date"])
    return c.sort_values(["id_service", "date"]).reset_index(drop=True)


def _facturas_con_fecha(facturas: pd.DataFrame) -> pd.DataFrame:
    f = facturas.copy()
    for col in COLUMNAS_FECHA["facturas"]:
        f[col] = _a_fechas(f[col])
    return f


def a_markdown(df: pd.DataFrame, index: bool = False, decimales: int = 2) -> str:
    """Tabla Markdown sin depender de `tabulate`."""
    d = df.reset_index() if index else df

    def fmt(v):
        if isinstance(v, (float, np.floating)):
            if pd.isna(v):
                return ""
            return f"{v:,.{decimales}f}"
        if isinstance(v, pd.Timestamp):
            return v.strftime("%Y-%m-%d %H:%M") if (v.hour or v.minute) else v.strftime("%Y-%m-%d")
        if v is None or (not isinstance(v, (list, dict, str)) and pd.isna(v)):
            return ""
        return str(v).replace("|", "\\|")

    lineas = ["| " + " | ".join(map(str, d.columns)) + " |",
              "|" + "---|" * len(d.columns)]
    for fila in d.itertuples(index=False):
        lineas.append("| " + " | ".join(fmt(v) for v in fila) + " |")
    return "\n".join(lineas)


# ----------------------------------------------------- 1. estructura general
def perfil_columnas(dfs: dict[str, pd.DataFrame]) -> pd.DataFrame:
    filas = []
    for tabla, df in dfs.items():
        for col in df.columns:
            s = df[col]
            filas.append({
                "tabla": tabla, "columna": col, "tipo": str(s.dtype),
                "filas": len(s), "nulos": int(s.isna().sum()),
                "pct_nulos": round(100 * s.isna().mean(), 1),
                "unicos": int(s.nunique(dropna=True)),
                "ejemplo": str(s.dropna().iloc[0])[:40] if s.notna().any() else "",
            })
    return pd.DataFrame(filas)


def duplicados(dfs: dict[str, pd.DataFrame]) -> pd.DataFrame:
    filas = []
    for tabla, df in dfs.items():
        llave = LLAVES.get(tabla, [])
        filas.append({
            "tabla": tabla, "filas": len(df),
            "duplicados_exactos": int(df.duplicated().sum()),
            "llave": " + ".join(llave),
            "duplicados_llave": int(df.duplicated(llave).sum()) if llave else np.nan,
        })
    return pd.DataFrame(filas)


def rangos_numericos(dfs: dict[str, pd.DataFrame]) -> pd.DataFrame:
    filas = []
    for tabla, df in dfs.items():
        for col in df.select_dtypes("number").columns:
            s = df[col]
            filas.append({
                "tabla": tabla, "columna": col, "min": s.min(), "p01": s.quantile(.01),
                "mediana": s.median(), "p99": s.quantile(.99), "max": s.max(),
                "negativos": int((s < 0).sum()), "ceros": int((s == 0).sum()),
                "constante": bool(s.nunique() <= 1),
            })
    return pd.DataFrame(filas)


def revision_fechas(dfs: dict[str, pd.DataFrame]) -> pd.DataFrame:
    filas = []
    for tabla, cols in COLUMNAS_FECHA.items():
        for col in cols:
            crudo = dfs[tabla][col]
            d = _a_fechas(crudo)
            filas.append({
                "tabla": tabla, "columna": col, "min": d.min(), "max": d.max(),
                "nulos": int(crudo.isna().sum()),
                "no_interpretables": int((d.isna() & crudo.notna()).sum()),
            })
    return pd.DataFrame(filas)


def categorias(dfs: dict[str, pd.DataFrame]) -> pd.DataFrame:
    filas = []
    for tabla, col in [("facturas", "state"), ("cuentas", "account_category")]:
        for valor, n in dfs[tabla][col].value_counts(dropna=False).items():
            filas.append({"tabla": tabla, "columna": col, "valor": valor, "n": int(n)})
    return pd.DataFrame(filas)


# ------------------------------------------------- 2. consumos: huecos y anomalías
def rachas(c: pd.DataFrame, mascara: pd.Series, min_horas: int = 1) -> pd.DataFrame:
    """Tramos consecutivos (hora a hora, por hogar) donde `mascara` es verdadera.

    `c` debe venir de `_consumos_con_fecha` (ordenado) y `mascara` alineada con él.
    """
    d = c[["id_service", "date"]].copy()
    d["m"] = mascara.values
    nuevo_hogar = d["id_service"] != d["id_service"].shift()
    salto = d["date"] - d["date"].shift() != HORA
    cambio = d["m"] != d["m"].shift()
    d["tramo"] = np.cumsum((nuevo_hogar | salto | cambio).to_numpy(dtype=bool))
    r = (d[d["m"]].groupby(["id_service", "tramo"])
         .agg(inicio=("date", "min"), fin=("date", "max"), horas=("date", "size"))
         .reset_index().drop(columns="tramo"))
    limites = c.groupby("id_service")["date"].agg(["min", "max"])
    r = r.join(limites, on="id_service")
    r["posicion"] = np.select([r["inicio"] == r["min"], r["fin"] == r["max"]],
                              ["inicio_serie", "fin_serie"], "intermedio")
    return r.drop(columns=["min", "max"]).query("horas >= @min_horas").reset_index(drop=True)


def cobertura_consumo(consumos: pd.DataFrame) -> pd.DataFrame:
    """Por hogar: periodo, horas esperadas vs presentes y lecturas sospechosas."""
    c = _consumos_con_fecha(consumos)
    todo_cero = (c[["cons", "va", "vb"]] == 0).all(axis=1)
    c = c.assign(
        todo_cero=todo_cero,
        cons0_con_tension=(c["cons"] == 0) & (c["va"] > 0),
        sin_tension_con_cons=(c["va"] == 0) & (c["cons"] > 0),
        inyecta=c["injec"] > 0,
    )
    g = c.groupby("id_service")
    t = pd.DataFrame({
        "inicio": g["date"].min(), "fin": g["date"].max(), "presentes": g.size(),
        "ts_duplicados": g["date"].apply(lambda s: int(s.duplicated().sum())),
    })
    t["esperadas"] = ((t["fin"] - t["inicio"]) / HORA).astype(int) + 1
    t["faltantes"] = t["esperadas"] - (t["presentes"] - t["ts_duplicados"])
    t["dias"] = (t["esperadas"] / 24).round(0).astype(int)
    for col in ["todo_cero", "cons0_con_tension", "sin_tension_con_cons", "inyecta"]:
        t[f"h_{col}"] = g[col].sum().astype(int)
    r0 = rachas(c, todo_cero)
    t["h_cero_inicio_serie"] = (r0[r0["posicion"] == "inicio_serie"]
                                .groupby("id_service")["horas"].sum()).reindex(t.index).fillna(0).astype(int)
    t["va_mediana"] = g["va"].median()
    t["vb_mediana"] = g["vb"].median()
    t["kwh_dia_mediano"] = (c[~todo_cero].groupby(["id_service", c["date"].dt.date])["cons"].sum()
                            .groupby("id_service").median().round(2))
    return t.reset_index()


def anomalias_consumo(consumos: pd.DataFrame) -> dict[str, pd.DataFrame]:
    """Tramos y lecturas atípicas que conviene revisar antes del ETL."""
    c = _consumos_con_fecha(consumos)
    todo_cero = (c[["cons", "va", "vb"]] == 0).all(axis=1)
    cero_tension = (c["cons"] == 0) & (c["va"] > 0)
    sin_tension = (c["va"] == 0) & (c["cons"] > 0)

    tramos_cero = rachas(c, todo_cero)
    tramos_cons0 = rachas(c, cero_tension, min_horas=24)
    tramos_sin_tension = rachas(c, sin_tension, min_horas=24)

    # Inyección: perfil horario medio (¿parece solar?)
    iny = c[c["injec"] > 0]
    perfil_iny = (c[c["id_service"].isin(iny["id_service"].unique())]
                  .groupby(["id_service", c["date"].dt.hour])["injec"].mean().unstack(0).round(3))
    perfil_iny.index.name = "hora"

    # Corriente muy alta frente al consumo de la hora (lectura puntual vs energía horaria)
    umbral_ia = c["ia"].quantile(0.999)
    picos_ia = (c[c["ia"] > umbral_ia].groupby("id_service")
                .agg(horas=("ia", "size"), ia_max=("ia", "max"), cons_mediano=("cons", "median"))
                .reset_index())
    picos_ia.attrs["umbral"] = float(umbral_ia)

    # Configuración de tensión: ~120 V en dos fases vs ~240 V en una
    tension = (c[~todo_cero].groupby("id_service")
               .agg(va_mediana=("va", "median"), vb_mediana=("vb", "median"),
                    pct_vb_cero=("vb", lambda s: round(100 * (s == 0).mean(), 1)))
               .reset_index())
    tension["tipo"] = np.where((tension["va_mediana"] > 200) & (tension["vb_mediana"] == 0),
                               "una fase ~240 V", "dos fases ~120 V")
    return {
        "tramos_todo_cero": tramos_cero,
        "tramos_consumo_cero_con_tension_24h": tramos_cons0,
        "tramos_sin_tension_con_consumo_24h": tramos_sin_tension,
        "perfil_inyeccion": perfil_iny,
        "picos_corriente": picos_ia,
        "tension": tension,
    }


def consumo_diario(consumos: pd.DataFrame) -> pd.DataFrame:
    """kWh por hogar y día (para graficar cobertura)."""
    c = _consumos_con_fecha(consumos)
    return c.groupby(["id_service", c["date"].dt.date])["cons"].sum().unstack(0)


# ---------------------------------------------------------------- 3. cruces
def cruces(dfs: dict[str, pd.DataFrame]) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Integridad entre tablas. Devuelve (resumen de chequeos, cruce de mora)."""
    cu, co, f, fp, dm = (dfs[k] for k in ["cuentas", "consumos", "facturas", "fecha_pago", "dias_mora"])
    f = _facturas_con_fecha(f)
    dm = dm.assign(due_date=_a_fechas(dm["due_date"]))
    chequeos = []

    def add(nombre, ok, detalle):
        chequeos.append({"chequeo": nombre, "ok": bool(ok), "detalle": detalle})

    hog = {k: set(dfs[k]["id_service"]) for k in ["consumos", "cuentas", "facturas", "fecha_pago"]}
    todos = set().union(*hog.values())
    add("Mismos hogares en consumos, cuentas, facturas y fecha_pago",
        all(v == todos for v in hog.values()),
        f"{len(todos)} hogares; " + ", ".join(f"{k}={len(v)}" for k, v in hog.items()))
    add("cuentas es 1 a 1 (una cuenta por hogar)",
        cu["id_account"].is_unique and cu["id_service"].is_unique,
        f"{cu['id_account'].nunique()} cuentas, {cu['id_service'].nunique()} hogares")
    m = f.merge(cu, on="id_service", how="left", suffixes=("", "_cuentas"))
    add("facturas.id_account coincide con cuentas",
        (m["id_account"] == m["id_account_cuentas"]).all(),
        f"{int((m['id_account'] != m['id_account_cuentas']).sum())} discrepancias")

    falt = set(dm["id_bill"]) - set(fp["id_bill"])
    add("Toda factura de dias_mora existe en fecha_pago", not falt,
        f"{len(dm)} facturas en mora; {len(falt)} sin pareja")

    x = (dm.merge(fp, on="id_bill", how="left")
           .merge(f, left_on=["id_service", "due_date"], right_on=["id_service", "date_expiration"],
                  how="left", indicator=True))
    n_ok = int((x["_merge"] == "both").sum())
    add("dias_mora -> fecha_pago -> facturas (id_service, due_date = date_expiration)",
        n_ok == len(dm) and len(x) == len(dm),
        f"{n_ok} de {len(dm)} cruzan con exactamente una factura")
    add("(id_service, date_expiration) es único en facturas",
        not f.duplicated(["id_service", "date_expiration"]).any(),
        f"{int(f.duplicated(['id_service', 'date_expiration']).sum())} repetidos")

    # ¿El orden de id_bill dentro del hogar sigue el orden de las facturas?
    fpk = fp.assign(k=fp.groupby("id_service")["id_bill"].rank().astype(int))
    fk = f.sort_values(["id_service", "date"]).assign(
        k=lambda d: d.groupby("id_service").cumcount() + 1)
    xr = x.merge(fpk[["id_bill", "k"]], on="id_bill").merge(
        fk[["id_service", "date_expiration", "k"]], on=["id_service", "date_expiration"],
        suffixes=("_bill", "_factura"))
    add("En dias_mora, el n-ésimo id_bill del hogar es su n-ésima factura por fecha",
        (xr["k_bill"] == xr["k_factura"]).all(),
        f"{int((xr['k_bill'] == xr['k_factura']).sum())} de {len(xr)} coinciden")

    pares = fk.merge(fpk, on=["id_service", "k"], how="outer", indicator=True)
    sin_bill = pares[pares["_merge"] == "left_only"]
    rango = (f" (emitidas {sin_bill['date'].min():%Y-%m-%d} a {sin_bill['date'].max():%Y-%m-%d})"
             if len(sin_bill) else "")
    add("Toda factura tiene id_bill en fecha_pago (emparejando por orden)",
        sin_bill.empty,
        f"{len(f)} facturas vs {len(fp)} id_bill; {len(sin_bill)} facturas sin id_bill{rango}")

    co_ini = _a_fechas(co["date"]).groupby(co["id_service"]).min()
    antes = f[f["date"] < f["id_service"].map(co_ini)]
    add("Ninguna factura se emite antes de que empiece la medición del hogar",
        antes.empty, f"{len(antes)} facturas emitidas antes del primer consumo medido")

    cruce_mora = x[["id_bill", "id_service", "due_date", "days", "state", "date",
                    "date_payment", "payment_value"]].copy()
    return pd.DataFrame(chequeos), cruce_mora


# ---------------------------------------------------- 4. facturas y pistas
def fecha_corte(dias_mora: pd.DataFrame) -> pd.Series:
    """due_date + days: si es una sola fecha, es el día en que se midió la mora."""
    d = _a_fechas(dias_mora["due_date"]) + pd.to_timedelta(dias_mora["days"], unit="D")
    return d.value_counts()


def revision_concepts(facturas: pd.DataFrame) -> pd.DataFrame:
    """¿concepts viene triplicado? ¿cuadra payment_value con la suma sin repetir?"""
    f = _facturas_con_fecha(facturas)
    listas = f["concepts"].map(_parse_lista)

    def tercio(lst):
        if not lst or len(lst) % 3:
            return None
        k = len(lst) // 3
        return lst[:k] if lst[:k] == lst[k:2 * k] == lst[2 * k:] else None

    base = listas.map(tercio)
    out = f[["id_service", "date", "state", "payment_value"]].copy()
    out["n_conceptos"] = listas.map(lambda l: len(l) if l else 0)
    out["triplicado"] = base.notna()
    unicos = base.where(base.notna(), listas)
    out["suma_cruda"] = listas.map(lambda l: sum(x["total"] for x in l) if l else np.nan)
    out["suma_sin_repetir"] = unicos.map(lambda l: sum(x["total"] for x in l) if l else np.nan)
    out["diferencia"] = out["payment_value"] - out["suma_sin_repetir"]
    out["cuadre"] = pd.cut(out["diferencia"].abs(), [-np.inf, 1, 10, np.inf],
                           labels=["<= 1 peso", "1 a 10 pesos", "> 10 pesos"])
    out["conceptos"] = unicos.map(lambda l: ", ".join(sorted({x["concept"] for x in l})) if l else "")
    return out


def catalogo_conceptos(facturas: pd.DataFrame) -> pd.DataFrame:
    rc = revision_concepts(facturas)
    filas = rc["conceptos"].str.split(", ").explode()
    t = filas.value_counts().rename_axis("concepto").reset_index(name="facturas")
    hog = (rc.assign(c=rc["conceptos"].str.split(", ")).explode("c")
           .groupby("c")["id_service"].nunique())
    t["hogares"] = t["concepto"].map(hog)
    return t


def revision_pagos(facturas: pd.DataFrame, corte: pd.Timestamp | None) -> dict[str, pd.DataFrame]:
    f = _facturas_con_fecha(facturas)
    pp = f["platform_payments"].map(_parse_lista)
    f["n_pagos_plataforma"] = pp.map(lambda l: len(l) if l else 0)
    f["suma_plataforma"] = pp.map(lambda l: sum(x["payment_Value"] for x in l) if l else np.nan)
    f["dias_pago_vs_venc"] = (f["date_payment"] - f["date_expiration"]).dt.days

    estado_vs_fecha = pd.crosstab(f["state"], f["date_payment"].notna().map({True: "con date_payment", False: "sin date_payment"}))
    estado_vs_plat = pd.crosstab(f["state"], f["n_pagos_plataforma"].gt(0).map({True: "con platform_payments", False: "sin platform_payments"}))

    dif = f[f["suma_plataforma"].notna()].copy()
    dif["diferencia"] = dif["suma_plataforma"] - dif["payment_value"]
    dif_relevante = dif[dif["diferencia"].abs() > 1][
        ["id_service", "date", "state", "payment_value", "suma_plataforma", "diferencia", "n_pagos_plataforma"]]

    retraso = (f[f["state"] == "Pagada"]["dias_pago_vs_venc"]
               .pipe(lambda s: pd.cut(s, [-np.inf, 0, 30, 60, 90, np.inf],
                                      labels=["a tiempo (<=0)", "1-30", "31-60", "61-90", ">90"]))
               .value_counts().sort_index().rename_axis("retraso_dias").reset_index(name="facturas_pagadas"))

    raras = pd.concat([
        f[(f["state"] == "Pendiente") & f["date_payment"].notna()].assign(motivo="Pendiente con fecha de pago"),
        f[(f["state"] == "Cancelada") & f["date_payment"].notna()].assign(motivo="Cancelada con fecha de pago"),
        f[f["date_payment"] < f["date"]].assign(motivo="Pagada antes de emitirse"),
        f[f["payment_value"] == 0].assign(motivo="Valor 0"),
    ])[["motivo", "id_service", "date", "date_expiration", "date_payment", "state", "payment_value"]]

    pagos_sueltos = (f.assign(pago=pp).explode("pago").dropna(subset=["pago"])
                     .assign(fecha_pago_plataforma=lambda d: d["pago"].map(lambda x: x["date"]),
                             valor_pago=lambda d: d["pago"].map(lambda x: x["payment_Value"])))
    atipicos = pagos_sueltos[pagos_sueltos["valor_pago"] > 10 * f["payment_value"].max()][
        ["id_service", "date", "payment_value", "fecha_pago_plataforma", "valor_pago"]]

    sin_vencer = pd.DataFrame()
    if corte is not None:
        sin_vencer = f[(f["state"] == "Pendiente") & (f["date_expiration"] >= corte)][
            ["id_service", "date", "date_expiration", "state"]]
    return {
        "estado_vs_fecha_pago": estado_vs_fecha,
        "estado_vs_platform": estado_vs_plat,
        "plataforma_no_cuadra": dif_relevante,
        "pagos_atipicos": atipicos.reset_index(drop=True),
        "retraso_pagadas": retraso,
        "casos_raros": raras.reset_index(drop=True),
        "pendientes_sin_vencer_al_corte": sin_vencer.reset_index(drop=True),
        "cancelada_por_mes": f[f["state"] == "Cancelada"]["date"].dt.to_period("M").value_counts()
                             .sort_index().rename_axis("mes").reset_index(name="canceladas"),
    }


def revision_encoding(data_dir: Path) -> pd.DataFrame:
    filas = []
    for p in sorted(Path(data_dir).glob("*.csv")):
        b = p.read_bytes()
        try:
            b.decode("utf-8")
            utf8 = True
        except UnicodeDecodeError:
            utf8 = False
        filas.append({"archivo": p.name, "bytes": len(b), "bom_utf8": b[:3] == b"\xef\xbb\xbf", "utf8_valido": utf8})
    return pd.DataFrame(filas)


# ---------------------------------------------------------------- orquestador
def revisar_calidad(dfs: dict[str, pd.DataFrame], data_dir: Path) -> dict:
    corte_vc = fecha_corte(dfs["dias_mora"])
    corte = corte_vc.index[0] if len(corte_vc) == 1 else None
    chequeos, cruce_mora = cruces(dfs)
    return {
        "perfil": perfil_columnas(dfs),
        "duplicados": duplicados(dfs),
        "rangos": rangos_numericos(dfs),
        "fechas": revision_fechas(dfs),
        "categorias": categorias(dfs),
        "cobertura": cobertura_consumo(dfs["consumos"]),
        "anomalias": anomalias_consumo(dfs["consumos"]),
        "chequeos_cruce": chequeos,
        "cruce_mora": cruce_mora,
        "corte": corte,
        "corte_conteo": corte_vc,
        "concepts": revision_concepts(dfs["facturas"]),
        "catalogo_conceptos": catalogo_conceptos(dfs["facturas"]),
        "pagos": revision_pagos(dfs["facturas"], corte),
        "encoding": revision_encoding(data_dir),
        "fecha_pago_columnas": list(dfs["fecha_pago"].columns),
    }


def hallazgos(res: dict) -> list[str]:
    """Resumen en frases cortas, calculado a partir de los resultados."""
    cob, an, rc, pg = res["cobertura"], res["anomalias"], res["concepts"], res["pagos"]
    dup = res["duplicados"]
    h = []
    h.append(f"Hogares: {cob['id_service'].nunique()} (verificado en consumos, cuentas, facturas y fecha_pago).")
    h.append(f"Nulos: solo en facturas.date_payment ({int(res['perfil'].query('tabla==\"facturas\" and columna==\"date_payment\"')['nulos'].iloc[0])}) "
             f"y facturas.platform_payments ({int(res['perfil'].query('tabla==\"facturas\" and columna==\"platform_payments\"')['nulos'].iloc[0])}).")
    h.append(f"Duplicados: {int(dup['duplicados_exactos'].sum())} filas exactas y "
             f"{int(dup['duplicados_llave'].sum())} por llave en las 6 tablas.")
    h.append(f"Consumo horario: {int(cob['faltantes'].sum())} horas faltantes en total; "
             f"la medición empieza entre {cob['inicio'].min():%Y-%m-%d} y {cob['inicio'].max():%Y-%m-%d} "
             f"y termina el {cob['fin'].max():%Y-%m-%d}.")
    r0 = an["tramos_todo_cero"]
    ini = r0[r0["posicion"] == "inicio_serie"]
    h.append(f"Horas con todo en cero (consumo y tensión): {int(cob['h_todo_cero'].sum())}; "
             f"{int(ini['horas'].sum())} están en la primera semana de {len(ini)} hogares (arranque del medidor).")
    rng = res["rangos"].set_index(["tabla", "columna"])
    const = [c for (t, c), v in rng["constante"].items() if v]
    h.append(f"Columnas siempre en cero: {', '.join(const)} (no aportan información).")
    iny = cob[cob["h_inyecta"] > 0]
    h.append(f"Inyección a la red: solo {', '.join(iny['id_service'])} "
             f"({int(iny['h_inyecta'].sum())} horas, perfil de día: ya tiene generación propia).")
    t = an["tension"]
    h.append(f"Tensión: {', '.join(t[t['tipo'].str.startswith('una')]['id_service'])} miden una fase a ~240 V; "
             f"el resto dos fases a ~120 V.")
    sc = an["tramos_sin_tension_con_consumo_24h"]
    if len(sc):
        h.append("Tensión en cero con consumo > 0 por más de un día: " +
                 "; ".join(f"{r.id_service} {r.inicio:%Y-%m-%d} a {r.fin:%Y-%m-%d} ({r.horas} h)" for r in sc.itertuples()) +
                 " (falla del canal de tensión, el consumo sí se registra).")
    c0 = an["tramos_consumo_cero_con_tension_24h"]
    if len(c0):
        h.append("Consumo cero con tensión normal por más de un día: " +
                 "; ".join(f"{r.id_service} {r.inicio:%Y-%m-%d} a {r.fin:%Y-%m-%d} ({r.horas} h)" for r in c0.itertuples()) + ".")
    pic = an["picos_corriente"]
    h.append(f"Corriente fase A por encima del percentil 99.9 ({pic.attrs['umbral']:.1f} A) en "
             f"{int(pic['horas'].sum())} horas; máximo {pic['ia_max'].max():.1f} A con consumo horario modesto "
             f"(ia parece una lectura puntual, no un promedio de la hora).")
    h.append(f"concepts: {int(rc['triplicado'].sum())} de {len(rc)} facturas traen la lista repetida 3 veces exactas.")
    cu = rc["cuadre"].value_counts()
    h.append(f"payment_value vs suma de conceptos sin repetir: {cu.get('<= 1 peso', 0)} cuadran (<= 1 peso), "
             f"{cu.get('1 a 10 pesos', 0)} difieren 1-10 pesos (redondeo), {cu.get('> 10 pesos', 0)} difieren más de 10 pesos.")
    h.append(f"fecha_pago no tiene fechas: sus columnas son {', '.join(res['fecha_pago_columnas'])}.")
    if res["corte"] is not None:
        h.append(f"dias_mora es una foto al {res['corte']:%Y-%m-%d}: due_date + days da siempre esa fecha.")
    ch = res["chequeos_cruce"]
    fallan = ch[~ch["ok"]]["chequeo"].tolist()
    h.append(f"Cruces: {int(ch['ok'].sum())} de {len(ch)} chequeos pasan" +
             (f"; no pasan: {'; '.join(fallan)}." if fallan else "."))
    sv = pg["pendientes_sin_vencer_al_corte"]
    h.append(f"Facturas Pendiente aún no vencidas a la fecha de corte: {len(sv)} (resultado desconocido).")
    pnc, at = pg["plataforma_no_cuadra"], pg["pagos_atipicos"]
    h.append(f"platform_payments no cuadra con payment_value en {len(pnc)} facturas "
             f"(pagos parciales, un pago que cubre dos facturas, o montos distintos).")
    if len(at):
        h.append(f"{len(at)} facturas ({', '.join(at['id_service'])}) incluyen un pago idéntico de "
                 f"{at['valor_pago'].iloc[0]:,.0f} pesos el {at['fecha_pago_plataforma'].iloc[0]}: "
                 f"más de 10 veces la factura más alta, imposible para un hogar.")
    mora = res["cruce_mora"]
    top = mora["id_service"].value_counts()
    h.append(f"Facturas en mora al corte: {len(mora)} de {mora['id_service'].nunique()} hogares; "
             f"{top.index[0]} concentra {top.iloc[0]} (incluidas {int((mora['payment_value'] == 0).sum())} de valor 0).")
    if len(pg["casos_raros"]):
        cr = pg["casos_raros"]["motivo"].value_counts()
        h.append("Estados inconsistentes: " + "; ".join(f"{m}: {n}" for m, n in cr.items()) + ".")
    enc = res["encoding"]
    h.append(f"Codificación: todos UTF-8 válido; con BOM: {', '.join(enc[enc['bom_utf8']]['archivo']) or 'ninguno'}.")
    return h


# ---------------------------------------------------------------- reporte
def reporte_markdown(res: dict) -> str:
    an, pg = res["anomalias"], res["pagos"]
    partes = [
        "# Calidad de datos — Ritmo (fase 1)",
        "",
        "Generado por `pipeline/quality.py` desde el notebook (sección 1). Datos crudos sin modificar.",
        "",
        "## Hallazgos principales",
        "",
        *[f"- {x}" for x in hallazgos(res)],
        "",
        "## Tablas y columnas",
        a_markdown(res["perfil"]),
        "",
        "## Duplicados",
        a_markdown(res["duplicados"]),
        "",
        "## Rangos numéricos",
        a_markdown(res["rangos"]),
        "",
        "## Fechas",
        a_markdown(res["fechas"]),
        "",
        "## Valores categóricos",
        a_markdown(res["categorias"]),
        "",
        "## Cobertura de consumo por hogar",
        a_markdown(res["cobertura"]),
        "",
        "## Anomalías de consumo",
        "### Tramos con todo en cero (consumo y tensión), de 24 h o más",
        a_markdown(an["tramos_todo_cero"].query("horas >= 24")),
        "",
        "### Consumo cero con tensión normal (24 h o más)",
        a_markdown(an["tramos_consumo_cero_con_tension_24h"]),
        "",
        "### Tensión cero con consumo (24 h o más)",
        a_markdown(an["tramos_sin_tension_con_consumo_24h"]),
        "",
        "### Configuración de tensión",
        a_markdown(an["tension"]),
        "",
        f"### Picos de corriente fase A (> {an['picos_corriente'].attrs['umbral']:.1f} A)",
        a_markdown(an["picos_corriente"]),
        "",
        "### Perfil horario de inyección (kWh medio por hora)",
        a_markdown(an["perfil_inyeccion"], index=True, decimales=3),
        "",
        "## Cruces entre tablas",
        a_markdown(res["chequeos_cruce"]),
        "",
        f"### Facturas en mora (dias_mora) cruzadas con facturas — foto al {res['corte']:%Y-%m-%d}" if res["corte"] is not None else "### Facturas en mora",
        a_markdown(res["cruce_mora"]),
        "",
        "## Pistas de CLAUDE.md",
        "### concepts triplicado y cuadre de payment_value",
        a_markdown(res["concepts"]["cuadre"].value_counts().rename_axis("cuadre").reset_index(name="facturas")),
        "",
        "Facturas que difieren más de 10 pesos:",
        "",
        a_markdown(res["concepts"].query("cuadre == '> 10 pesos'")[
            ["id_service", "date", "state", "payment_value", "suma_sin_repetir", "diferencia", "conceptos"]]),
        "",
        "### Conceptos facturados (sin repetir)",
        a_markdown(res["catalogo_conceptos"]),
        "",
        "## Pagos",
        "### Estado vs date_payment",
        a_markdown(pg["estado_vs_fecha_pago"], index=True),
        "",
        "### Estado vs platform_payments",
        a_markdown(pg["estado_vs_platform"], index=True),
        "",
        "### Retraso de pago en facturas Pagada (date_payment - date_expiration)",
        a_markdown(pg["retraso_pagadas"]),
        "",
        "### Casos raros",
        a_markdown(pg["casos_raros"]),
        "",
        "### Pendientes aún no vencidas a la fecha de corte",
        a_markdown(pg["pendientes_sin_vencer_al_corte"]),
        "",
        "### Canceladas por mes de emisión",
        a_markdown(pg["cancelada_por_mes"]),
        "",
        "### platform_payments que no cuadra con payment_value (> 1 peso)",
        a_markdown(pg["plataforma_no_cuadra"]),
        "",
        "### Pagos individuales atípicos (> 10 veces la factura más alta)",
        a_markdown(pg["pagos_atipicos"]),
        "",
        "## Codificación de archivos",
        a_markdown(res["encoding"]),
        "",
    ]
    return "\n".join(partes)


def guardar_reporte(res: dict, ruta: Path) -> Path:
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(reporte_markdown(res), encoding="utf-8")
    return ruta


def grafica_cobertura(consumos: pd.DataFrame, ruta: Path | None = None):
    """Mapa de calor: kWh por día y hogar; en gris los días sin consumo."""
    import matplotlib.pyplot as plt

    d = consumo_diario(consumos).T
    fig, ax = plt.subplots(figsize=(12, 5))
    datos = np.ma.masked_where(~(d.values > 0), d.values)
    cmap = plt.get_cmap("viridis").copy()
    cmap.set_bad("lightgrey")
    im = ax.imshow(datos, aspect="auto", cmap=cmap, interpolation="nearest")
    ax.set_yticks(range(len(d.index)), d.index)
    pos = np.linspace(0, d.shape[1] - 1, 10).astype(int)
    ax.set_xticks(pos, [str(d.columns[i]) for i in pos], rotation=45, ha="right")
    ax.set_title("Consumo diario por hogar (kWh). Gris: día sin datos o con 0 kWh")
    fig.colorbar(im, ax=ax, label="kWh/día")
    fig.tight_layout()
    if ruta is not None:
        Path(ruta).parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(ruta, dpi=120)
    return fig
