"""ETL (sección 2): reglas aprobadas tras la fase de calidad.

Principios:
- Los CSV originales no se tocan; las salidas van a data/interim.
- No se borran filas: lo dudoso se marca con columnas `flag`/motivo.
- Cada regla deja constancia en un `Registro` (qué, por qué, filas antes/después, afectadas).

Reglas (numeración acordada):
 R1  fechas y listas; `concepts` se reduce al primer tercio solo si los 3 bloques son idénticos
 R2  payment_value es el valor oficial; se marca si no cuadra con los conceptos
 R3  "sin dato" solo si consumo, inyección, corrientes y todas las tensiones son 0
 R4  falla de lectura solo con evidencia: se vacían tensiones y corrientes afectadas, se
     conservan consumo y energías, se marca la hora; vb=0/ib=0 en una fase es normal (decisión 3)
 R5  caída de consumo: se marca, se conservan los ceros, no se interpreta
 R6  señal de autogeneración; `cons` es la energía tomada de la red
 R7  mora = pagada más de 30 días después del vencimiento o sin pagar; el día 30 es a tiempo
     (decisión 2); se etiqueta solo si vencimiento + 30 <= corte
 R8  canceladas y valor 0 no se etiquetan (no se borran); el significado de "Cancelada"
     no viene en los datos, por eso quedan fuera (decisión 1)
 R9  facturas en dias_mora con fecha de pago: se marcan, no anulan R7
 R10 date_payment es la fecha oficial; se marca el pago atípico de plataforma
 R11 se quitan columnas sin información (ic, vc, account_category)
 R12 vista "lo conocido a una fecha" para construir historial sin fugas
"""
from __future__ import annotations

import ast
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import pandas as pd

from pipeline.config import (DATA_INTERIM, DIAS_GRACIA_MORA, DIAS_MIN_CAIDA, FACTOR_PAGO_ATIPICO,
                             FECHA_CORTE, HORAS_MIN_AUTOGENERACION, UMBRAL_CAIDA_CONSUMO)

MEDIDAS = ["cons", "injec", "reactive_in", "reactive_in_ex", "reactive_cap", "reactive_ex",
           "ia", "ib", "ic", "va", "vb", "vc"]
CORRIENTES = ["ia", "ib", "ic"]
TENSIONES = ["va", "vb", "vc"]


# ------------------------------------------------------------------ registro
@dataclass
class Registro:
    filas: list = field(default_factory=list)

    def add(self, regla, tabla, que, por_que, antes, despues, afectadas, detalle=""):
        self.filas.append({"regla": regla, "tabla": tabla, "que": que, "por_que": por_que,
                           "filas_antes": int(antes), "filas_despues": int(despues),
                           "afectadas": int(afectadas), "detalle": detalle})

    def tabla(self) -> pd.DataFrame:
        return pd.DataFrame(self.filas)


def _lista(x):
    if isinstance(x, str) and x.strip():
        return ast.literal_eval(x)
    return []


def _corte() -> pd.Timestamp:
    return pd.Timestamp(FECHA_CORTE)


# ------------------------------------------------------------- facturas: R1, R2, R10
def bill_key(id_service: pd.Series, fecha: pd.Series) -> pd.Series:
    return id_service.astype(str) + "_" + pd.to_datetime(fecha).dt.strftime("%Y%m%d")


def parsear_facturas(facturas: pd.DataFrame, reg: Registro) -> tuple[pd.DataFrame, pd.DataFrame]:
    """R1: fechas a datetime y `concepts` sin repetir (validando los 3 bloques)."""
    f = facturas.copy()
    n = len(f)
    for col in ["date", "date_expiration", "date_payment"]:
        f[col] = pd.to_datetime(f[col], errors="coerce")
    no_fecha = int((f[["date", "date_expiration"]].isna()).any(axis=1).sum())
    f.insert(0, "bill_key", bill_key(f["id_service"], f["date"]))
    if not f["bill_key"].is_unique:
        raise ValueError("bill_key no es único: hay dos facturas del mismo hogar el mismo día")
    reg.add("R1", "facturas", "Fechas a datetime; llave bill_key = id_service + fecha de emisión",
            "Las fechas venían como texto; facturas no trae id propio", n, len(f), n,
            f"{no_fecha} fechas de emisión/vencimiento no interpretables")

    listas = f["concepts"].map(_lista)
    n_crudo = listas.map(len)

    def bloques(lst):
        k = len(lst) // 3
        return len(lst) > 0 and len(lst) % 3 == 0 and lst[:k] == lst[k:2 * k] == lst[2 * k:]

    identicos = listas.map(bloques)
    unicos = [l[: len(l) // 3] if ok else l for l, ok in zip(listas, identicos)]
    f["n_conceptos_crudo"] = n_crudo
    f["concepts_bloques_identicos"] = identicos
    f["n_conceptos"] = [len(l) for l in unicos]

    conceptos = pd.DataFrame(
        [{"bill_key": k, "orden": i, **c} for k, lst in zip(f["bill_key"], unicos) for i, c in enumerate(lst)])
    reg.add("R1", "facturas_conceptos",
            "concepts: tomar el primer tercio solo si los 3 bloques son idénticos",
            "La lista viene repetida 3 veces; sumarla tal cual triplica los montos",
            int(n_crudo.sum()), len(conceptos), int(n_crudo.sum() - len(conceptos)),
            f"{int(identicos.sum())} de {n} facturas con 3 bloques idénticos; "
            f"{int((~identicos).sum())} se conservan completas y quedan marcadas")
    return f, conceptos


def cuadre_conceptos(f: pd.DataFrame, conceptos: pd.DataFrame, reg: Registro) -> pd.DataFrame:
    """R2: payment_value es oficial; se marca la diferencia con la suma de conceptos."""
    f = f.copy()
    suma = conceptos.groupby("bill_key")["total"].sum()
    f["suma_conceptos"] = f["bill_key"].map(suma)
    f["diferencia_conceptos"] = f["payment_value"] - f["suma_conceptos"]
    f["cuadre_conceptos"] = pd.cut(f["diferencia_conceptos"].abs(), [-np.inf, 1, 10, np.inf],
                                   labels=["<= 1 peso", "1 a 10 pesos", "> 10 pesos"]).astype("string")
    f["no_cuadra_conceptos"] = f["cuadre_conceptos"].eq("> 10 pesos")
    reg.add("R2", "facturas", "payment_value como valor oficial; marcar si no cuadra (> 10 pesos)",
            "No sabemos cuál es el correcto; marcar permite excluir o revisar después",
            len(f), len(f), int(f["no_cuadra_conceptos"].sum()),
            f"{int(f['cuadre_conceptos'].eq('1 a 10 pesos').sum())} difieren 1-10 pesos (redondeo, sin marca)")
    return f


def pagos_plataforma(f: pd.DataFrame, reg: Registro) -> tuple[pd.DataFrame, pd.DataFrame]:
    """R10: date_payment es la fecha oficial; pago atípico marcado y fuera de las sumas."""
    f = f.copy()
    filas = [{"bill_key": k, "orden": i, "fecha": p.get("date"), "metodo": p.get("method"),
              "valor": p.get("payment_Value")}
             for k, s in zip(f["bill_key"], f["platform_payments"]) for i, p in enumerate(_lista(s))]
    pp = pd.DataFrame(filas, columns=["bill_key", "orden", "fecha", "metodo", "valor"])
    pp["fecha"] = pd.to_datetime(pp["fecha"], errors="coerce")
    umbral = FACTOR_PAGO_ATIPICO * f["payment_value"].max()
    pp["atipico"] = pp["valor"] > umbral
    validos = pp[~pp["atipico"]]
    f["n_pagos_plataforma"] = f["bill_key"].map(pp.groupby("bill_key").size()).fillna(0).astype(int)
    f["suma_plataforma_valida"] = f["bill_key"].map(validos.groupby("bill_key")["valor"].sum())
    f["fecha_ultimo_pago_plataforma"] = f["bill_key"].map(validos.groupby("bill_key")["fecha"].max())
    f["pago_plataforma_atipico"] = f["bill_key"].isin(pp.loc[pp["atipico"], "bill_key"])
    f["fecha_plataforma_difiere"] = (f["fecha_ultimo_pago_plataforma"].notna() & f["date_payment"].notna()
                                     & (f["fecha_ultimo_pago_plataforma"] != f["date_payment"]))
    f["pago_antes_emision"] = f["date_payment"] < f["date"]
    reg.add("R10", "pagos_plataforma",
            f"Pagos individuales > {FACTOR_PAGO_ATIPICO} x la factura más alta se marcan y no se suman",
            "Un pago de 22,3 millones idéntico en 4 hogares es un error de carga",
            len(pp), len(pp), int(pp["atipico"].sum()), f"umbral {umbral:,.0f} pesos")
    reg.add("R10", "facturas", "date_payment es la fecha oficial de pago; se marca si la plataforma difiere",
            "Es la única fecha presente en todas las Pagada; la de plataforma falta en 123 facturas",
            len(f), len(f), int(f["fecha_plataforma_difiere"].sum()),
            f"{int(f['pago_antes_emision'].sum())} factura(s) pagada(s) antes de emitirse, marcada(s)")
    return f.drop(columns=["concepts", "platform_payments"]), pp


# ---------------------------------------------------------------- mora: R7, R8, R9
def cruzar_dias_mora(f: pd.DataFrame, dias_mora: pd.DataFrame, fecha_pago: pd.DataFrame) -> pd.DataFrame:
    """dias_mora -> fecha_pago (id_bill) -> facturas (id_service, due_date = date_expiration)."""
    dm = dias_mora.merge(fecha_pago, on="id_bill", how="left", validate="one_to_one")
    dm["due_date"] = pd.to_datetime(dm["due_date"])
    x = f.merge(dm.rename(columns={"due_date": "date_expiration", "days": "dias_mora_foto"}),
                on=["id_service", "date_expiration"], how="left", validate="one_to_one")
    if x["id_bill"].notna().sum() != len(dias_mora):
        raise ValueError("No todas las facturas de dias_mora cruzaron con facturas")
    x["en_dias_mora"] = x["id_bill"].notna()
    return x


def etiquetar_mora(f: pd.DataFrame, reg: Registro, dias_gracia: int = DIAS_GRACIA_MORA,
                   corte: pd.Timestamp | None = None) -> pd.DataFrame:
    """R7-R9. Una fila por factura; `mora` es 1/0, o nulo si no se etiqueta."""
    corte = _corte() if corte is None else corte
    f = f.copy()
    f["fecha_etiqueta"] = f["date_expiration"] + pd.Timedelta(days=dias_gracia)
    f["etiqueta_conocida"] = f["fecha_etiqueta"] <= corte
    pago_conocido = f["date_payment"].where(f["date_payment"] <= corte)
    # Decisión 2: pagar el día 30 es a tiempo; mora es pagar después del día 30 o no pagar.
    en_plazo = pago_conocido.notna() & (pago_conocido <= f["fecha_etiqueta"])
    f["motivo_exclusion"] = pd.Series(pd.NA, index=f.index, dtype="string")
    f.loc[f["payment_value"] == 0, "motivo_exclusion"] = "valor_0"
    f.loc[f["state_foto_final"] == "Cancelada", "motivo_exclusion"] = "cancelada"
    etiquetable = f["etiqueta_conocida"] & f["motivo_exclusion"].isna()
    f["mora"] = pd.Series(pd.NA, index=f.index, dtype="Int64")
    f.loc[etiquetable, "mora"] = (~en_plazo[etiquetable]).astype(int)
    # R9: en dias_mora (deuda abierta al corte) pero con pago registrado dentro del plazo
    f["conflicto_dias_mora"] = f["en_dias_mora"] & f["date_payment"].notna()
    f["conflicto_cambia_etiqueta"] = f["conflicto_dias_mora"] & f["mora"].eq(0).fillna(False)

    n = len(f)
    reg.add("R7", "facturas",
            f"mora = 1 si se pagó más de {dias_gracia} días después del vencimiento o no se pagó "
            f"(el día {dias_gracia} es a tiempo); solo si vencimiento + {dias_gracia} <= {corte:%Y-%m-%d}",
            "Una factura solo tiene resultado conocido cuando su plazo ya cerró al corte",
            n, n, int(f["etiqueta_conocida"].sum()),
            f"{int((~f['etiqueta_conocida']).sum())} facturas con plazo abierto al corte quedan sin etiqueta; "
            f"{int((en_plazo & (pago_conocido == f['fecha_etiqueta']) & etiquetable).sum())} pagadas justo el día "
            f"{dias_gracia} quedan a tiempo")
    canc = f["motivo_exclusion"].eq("cancelada").fillna(False)
    canc_mora = int((canc & f["etiqueta_conocida"] & ~en_plazo).sum())
    reg.add("R8", "facturas", "Canceladas y valor 0 no se etiquetan (se conservan con motivo)",
            "Una factura de valor 0 no tiene nada que pagar; el significado de 'Cancelada' "
            "(anulación, refacturación o castigo) no viene en los datos",
            n, n, int(f["motivo_exclusion"].notna().sum()),
            "; ".join(f"{k}: {v} (con plazo cerrado: {int((f['motivo_exclusion'].eq(k) & f['etiqueta_conocida']).sum())})"
                      for k, v in f["motivo_exclusion"].value_counts().items())
            + f"; si se etiquetaran, {canc_mora} canceladas serían mora (ver sensibilidad)")
    reg.add("R9", "facturas", "En dias_mora y con fecha de pago: se marca, no cambia la etiqueta de R7",
            "dias_mora es una foto; puede reflejar pagos parciales o desfasados",
            n, n, int(f["conflicto_dias_mora"].sum()),
            f"{int(f['conflicto_cambia_etiqueta'].sum())} quedarían en mora si dias_mora mandara")
    reg.add("R7", "facturas", "Etiqueta final", "Base para el modelo supervisado",
            n, int(f["mora"].notna().sum()), int(f["mora"].notna().sum()),
            f"mora={int(f['mora'].eq(1).sum())}, sin mora={int(f['mora'].eq(0).sum())}, "
            f"hogares={f.loc[f['mora'].notna(), 'id_service'].nunique()}")
    return f


def sensibilidad_etiqueta(f: pd.DataFrame, corte: pd.Timestamp | None = None) -> pd.DataFrame:
    """Cómo cambia el conteo de la etiqueta con decisiones alternativas (R7-R9)."""
    corte = _corte() if corte is None else corte
    pago = f["date_payment"].where(f["date_payment"] <= corte)

    def caso(nombre, gracia=DIAS_GRACIA_MORA, excluir=("cancelada", "valor_0"),
             dias_mora_manda=False, dia_limite_es_mora=False):
        lim = f["date_expiration"] + pd.Timedelta(days=gracia)
        conocida = lim <= corte
        excl = f["motivo_exclusion"].isin(list(excluir)).fillna(False)
        base = conocida & ~excl
        tarde = (pago >= lim) if dia_limite_es_mora else (pago > lim)
        mora = pago.isna() | tarde
        if dias_mora_manda:
            mora = mora | f["en_dias_mora"]
        m = mora[base]
        return {"escenario": nombre, "facturas": int(base.sum()), "mora": int(m.sum()),
                "sin_mora": int((~m).sum()), "tasa_mora": round(float(m.mean()), 3),
                "hogares": int(f.loc[base, "id_service"].nunique()),
                "hogares_con_mora": int(f.loc[base & mora, "id_service"].nunique())}

    filas = [
        caso("Base (R7 + R8)"),
        caso("Incluir canceladas", excluir=("valor_0",)),
        caso("Incluir valor 0", excluir=("cancelada",)),
        caso("Incluir canceladas y valor 0", excluir=()),
        caso("dias_mora manda sobre la fecha de pago (R9 alternativa)", dias_mora_manda=True),
        caso("Pagar justo el día 30 cuenta como mora", dia_limite_es_mora=True),
        caso("Gracia 0 días (pago después del vencimiento)", gracia=0),
        caso("Gracia 15 días", gracia=15),
        caso("Gracia 45 días", gracia=45),
        caso("Gracia 60 días", gracia=60),
    ]
    return pd.DataFrame(filas)


# --------------------------------------------------------- consumos: R3, R4, R5, R6, R11
def tipo_conexion(consumos: pd.DataFrame, validas: pd.Series) -> pd.Series:
    """'una fase' si vb y ib son 0 en todas las horas válidas; si no, 'dos fases'."""
    c = consumos[validas]
    una = c.groupby("id_service").apply(lambda d: bool((d["vb"] == 0).all() and (d["ib"] == 0).all()),
                                        include_groups=False)
    return una.map({True: "una fase", False: "dos fases"})


def limpiar_consumos(consumos: pd.DataFrame, reg: Registro) -> tuple[pd.DataFrame, pd.DataFrame]:
    c = consumos.copy()
    c["date"] = pd.to_datetime(c["date"])
    c = c.sort_values(["id_service", "date"]).reset_index(drop=True)
    n = len(c)

    # R3: sin dato
    sin_dato = (c[["cons", "injec"] + CORRIENTES + TENSIONES] == 0).all(axis=1)
    reactiva_no_cero = int((sin_dato & (c[["reactive_in", "reactive_in_ex", "reactive_cap", "reactive_ex"]] != 0)
                            .any(axis=1)).sum())
    c["sin_dato"] = sin_dato
    c.loc[sin_dato, MEDIDAS] = np.nan
    reg.add("R3", "consumos", "Sin dato solo si consumo, inyección, corrientes y todas las tensiones son 0",
            "Un medidor apagado reporta todo en 0; un 0 aislado puede ser real",
            n, n, int(sin_dato.sum()),
            f"medidas puestas en vacío y marcadas; {reactiva_no_cero} de esas horas tenían reactiva distinta de 0")

    # Tipo de conexión (con horas válidas): una tensión en 0 puede ser normal
    conexion = tipo_conexion(c, ~sin_dato)
    c["tipo_conexion"] = c["id_service"].map(conexion)
    una = c["tipo_conexion"].eq("una fase")

    # R4 (decisión 3): falla de lectura solo con evidencia.
    # - falla total: hubo energía y todas las tensiones de la conexión están en 0 -> el canal
    #   instantáneo falló: se vacían esas tensiones y las corrientes en 0 de las fases que existen.
    # - falla de fase: corriente > 0 sin tensión -> se vacía solo esa tensión (la corriente es real).
    # En "una fase", vb = 0 e ib = 0 son normales y nunca se vacían.
    # Consumo, inyección y reactivas se conservan siempre.
    energia = (c["cons"] > 0) | (c["injec"] > 0)
    todas_cero = (c["va"] == 0) & (una | (c["vb"] == 0))
    falla_total = ~sin_dato & energia & todas_cero
    falla_a = ~sin_dato & (c["va"] == 0) & (c["ia"] > 0)
    falla_b = ~sin_dato & ~una & (c["vb"] == 0) & (c["ib"] > 0)
    c["falla_lectura"] = falla_total | falla_a | falla_b
    vaciar = {
        "va": falla_total | falla_a,
        "vb": (falla_total & ~una) | falla_b,
        "ia": falla_total & (c["ia"] == 0),
        "ib": falla_total & ~una & (c["ib"] == 0),
    }
    for col, m in vaciar.items():
        c.loc[m, col] = np.nan
    sin_evid = int((~sin_dato & ~c["falla_lectura"] & (c["va"] == 0)).sum())
    reg.add("R4", "consumos",
            "Falla de lectura: energía registrada con todas las tensiones de la conexión en 0 "
            "(o fase con corriente y sin tensión); se vacían las tensiones y corrientes afectadas, "
            "se conservan consumo y energías, y se marca la hora",
            "Si hubo energía, hubo tensión y corriente: el 0 es del canal de medida instantánea",
            n, n, int(c["falla_lectura"].sum()),
            "por hogar: " + ", ".join(f"{k}={v}" for k, v in c[c['falla_lectura']].groupby('id_service').size().items())
            + "; celdas vaciadas: " + ", ".join(f"{k}={int(m.sum())}" for k, m in vaciar.items())
            + f"; {sin_evid} hora(s) con va=0 sin evidencia de falla no se marcan; "
              f"vb=0 e ib=0 en {', '.join(conexion[conexion.eq('una fase')].index)} son normales (una fase) y se respetan")

    # R5: caída de consumo (días completos válidos muy por debajo de la mediana del hogar)
    dia = c["date"].dt.normalize()
    diario = (c.assign(dia=dia).groupby(["id_service", "dia"])
              .agg(kwh=("cons", "sum"), horas=("cons", "count")).reset_index())
    completos = diario[diario["horas"] == 24].copy()
    completos["mediana"] = completos.groupby("id_service")["kwh"].transform("median")
    completos["bajo"] = completos["kwh"] < UMBRAL_CAIDA_CONSUMO * completos["mediana"]
    completos = completos.sort_values(["id_service", "dia"])
    nuevo = ((completos["bajo"] != completos.groupby("id_service")["bajo"].shift())
             | (completos["dia"].diff() != pd.Timedelta(days=1))
             | (completos["id_service"] != completos["id_service"].shift()))
    completos["tramo"] = np.cumsum(nuevo.to_numpy(dtype=bool))
    largo = completos.groupby("tramo")["bajo"].transform("size")
    dias_caida = completos.loc[completos["bajo"] & (largo >= DIAS_MIN_CAIDA), ["id_service", "dia"]]
    llave = pd.MultiIndex.from_frame(dias_caida)
    c["caida_consumo"] = pd.MultiIndex.from_arrays([c["id_service"], dia]).isin(llave)
    resumen_caida = (dias_caida.groupby("id_service")["dia"].agg(["min", "max", "size"]))
    reg.add("R5", "consumos",
            f"Caída de consumo: >= {DIAS_MIN_CAIDA} días seguidos con kWh < {UMBRAL_CAIDA_CONSUMO:.0%} "
            "de la mediana diaria del hogar; se marcan, no se cambian",
            "Puede ser comportamiento real; no hay evidencia para afirmar la causa",
            n, n, int(c["caida_consumo"].sum()),
            "; ".join(f"{k}: {r['min']:%Y-%m-%d} a {r['max']:%Y-%m-%d} ({r['size']} días)"
                      for k, r in resumen_caida.iterrows()))

    # R6: señal de autogeneración (cons = energía tomada de la red)
    horas_iny = c.groupby("id_service")["injec"].apply(lambda s: int((s > 0).sum()))
    autogen = horas_iny >= HORAS_MIN_AUTOGENERACION
    c["senal_autogeneracion"] = c["id_service"].map(autogen)
    reg.add("R6", "consumos",
            f"Señal de autogeneración si hay >= {HORAS_MIN_AUTOGENERACION} horas con inyección; "
            "cons se interpreta como energía tomada de la red",
            "Un hogar que inyecta consume más de lo que `cons` muestra",
            n, n, int(c["senal_autogeneracion"].sum()),
            ", ".join(f"{k} ({horas_iny[k]} h con inyección)" for k in autogen[autogen].index))

    # R11: columnas sin información
    constantes = [col for col in ["ic", "vc"] if c[col].dropna().nunique() <= 1]
    c = c.drop(columns=constantes)
    reg.add("R11", "consumos", f"Quitar columnas constantes: {', '.join(constantes)}",
            "Siempre 0 en todas las horas: no hay tercera fase", n, len(c), 0,
            f"columnas originales {len(consumos.columns)} -> {len(consumos.columns) - len(constantes)}; "
            "se agregan 5 marcas (sin_dato, tipo_conexion, falla_lectura, caida_consumo, senal_autogeneracion)")

    hogares = pd.DataFrame({
        "tipo_conexion": conexion,
        "senal_autogeneracion": autogen,
        "horas_inyeccion": horas_iny,
        "inicio_medicion": c.groupby("id_service")["date"].min(),
        "fin_medicion": c.groupby("id_service")["date"].max(),
        "horas_sin_dato": c.groupby("id_service")["sin_dato"].sum().astype(int),
        "horas_falla_lectura": c.groupby("id_service")["falla_lectura"].sum().astype(int),
        "dias_caida_consumo": resumen_caida["size"].reindex(conexion.index).fillna(0).astype(int),
    })
    hogares.index.name = "id_service"
    return c, hogares.reset_index()


def limpiar_cuentas(cuentas: pd.DataFrame, reg: Registro) -> pd.DataFrame:
    cu = cuentas.copy()
    if cu["account_category"].nunique() <= 1:
        cu = cu.drop(columns=["account_category"])
        reg.add("R11", "cuentas", "Quitar account_category", "Todas las cuentas son 'Natural'",
                len(cuentas), len(cu), 0)
    return cu


# ---------------------------------------------------------------- R12: sin fugas
def historial_conocido(facturas: pd.DataFrame, fecha, incluir_dia: bool = False) -> pd.DataFrame:
    """Facturas tal como se conocían en `fecha` (por defecto, estrictamente antes de ese día).

    - Solo facturas emitidas antes de `fecha`.
    - Pago, plataforma y etiqueta se vacían si se conocieron después.
    - dias_mora es una foto del corte: se vacía si `fecha` es anterior al corte.
    - `state_foto_final` se elimina: es el estado al final, no el de ese momento.
    """
    fecha = pd.Timestamp(fecha)
    conocido = (lambda s: s <= fecha) if incluir_dia else (lambda s: s < fecha)
    h = facturas[conocido(facturas["date"])].copy()
    h = h.drop(columns=[c for c in ["state_foto_final"] if c in h.columns])

    pago_ok = conocido(h["date_payment"]).fillna(False)
    h.loc[~pago_ok, "date_payment"] = pd.NaT
    for col in ["pago_antes_emision", "fecha_plataforma_difiere"]:
        if col in h:
            h.loc[~pago_ok, col] = False
    if "fecha_ultimo_pago_plataforma" in h:
        plat_ok = conocido(h["fecha_ultimo_pago_plataforma"]).fillna(False)
        h.loc[~plat_ok, ["fecha_ultimo_pago_plataforma", "suma_plataforma_valida"]] = np.nan
        h.loc[~plat_ok, "n_pagos_plataforma"] = 0
        h.loc[~plat_ok, "pago_plataforma_atipico"] = False
    if "mora" in h:
        et_ok = conocido(h["fecha_etiqueta"]).fillna(False)
        h.loc[~et_ok, "mora"] = pd.NA
        h.loc[~et_ok, "etiqueta_conocida"] = False
    if "en_dias_mora" in h and not conocido(pd.Series([_corte()])).iloc[0]:
        h["en_dias_mora"] = False
        h["dias_mora_foto"] = np.nan
        h["id_bill"] = pd.NA
        for col in ["conflicto_dias_mora", "conflicto_cambia_etiqueta"]:
            if col in h:
                h[col] = False
    return h


# ---------------------------------------------------------------- orquestador
def ejecutar_etl(dfs: dict[str, pd.DataFrame], salida: Path | None = DATA_INTERIM) -> dict:
    reg = Registro()
    f, conceptos = parsear_facturas(dfs["facturas"], reg)
    f = cuadre_conceptos(f, conceptos, reg)
    f, pp = pagos_plataforma(f, reg)
    f = f.rename(columns={"state": "state_foto_final"})
    f = cruzar_dias_mora(f, dfs["dias_mora"], dfs["fecha_pago"])
    f = etiquetar_mora(f, reg)
    banderas = ["concepts_bloques_identicos", "no_cuadra_conceptos", "pago_plataforma_atipico",
                "fecha_plataforma_difiere", "pago_antes_emision", "en_dias_mora", "etiqueta_conocida",
                "conflicto_dias_mora", "conflicto_cambia_etiqueta"]
    f[banderas] = f[banderas].fillna(False).astype(bool)
    consumos, hogares = limpiar_consumos(dfs["consumos"], reg)
    cuentas = limpiar_cuentas(dfs["cuentas"], reg)
    hogares = hogares.merge(cuentas, on="id_service", how="left", validate="one_to_one")

    out = {
        "consumos": consumos, "facturas": f, "facturas_conceptos": conceptos,
        "pagos_plataforma": pp, "hogares": hogares, "portafolio": dfs["portafolio"].copy(),
        "registro": reg.tabla(), "sensibilidad_etiqueta": sensibilidad_etiqueta(f),
    }
    if salida is not None:
        guardar(out, salida)
    return out


def guardar(out: dict, salida: Path) -> list[Path]:
    salida = Path(salida)
    salida.mkdir(parents=True, exist_ok=True)
    rutas = []
    for nombre, df in out.items():
        ruta = salida / f"{nombre}.parquet"
        df.to_parquet(ruta, index=False)
        rutas.append(ruta)
    return rutas
