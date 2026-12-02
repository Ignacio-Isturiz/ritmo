"""Probabilidad de mora (sección 7): regresión logística simple vs regla simple.

Flujo sin fugas:
1. `seleccionar` usa SOLO train (para ajustar) y val (para elegir variables, C, peso de
   clases y umbral). También elige la mejor regla simple en val.
2. `congelar` escribe la configuración elegida en un JSON ANTES de mirar test.
3. `evaluar_test` reajusta con lo conocido antes de test, evalúa test UNA vez y guarda el
   resultado. Si ya existe un resultado para la misma configuración, lo devuelve sin recalcular.
Imputación y escalado viven dentro del Pipeline: se ajustan solo con los datos de entrenamiento.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, precision_score, recall_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from pipeline.config import SEED
from pipeline.split import entrenamiento_para

CONJUNTOS = {
    "historial_pago": ["n_vencidas_sin_pago", "tasa_mora_conocida", "dias_retraso_ultimo_pago"],
    "historial_pago+factura": ["n_vencidas_sin_pago", "tasa_mora_conocida", "dias_retraso_ultimo_pago",
                               "intereses_mora_en_factura", "log_valor", "cambio_valor"],
    "todas": ["n_vencidas_sin_pago", "tasa_mora_conocida", "n_etiquetas_conocidas", "dias_retraso_ultimo_pago",
              "intereses_mora_en_factura", "log_valor", "cambio_valor", "kwh_30d"],
}
REGLAS = {
    "vencidas_sin_pago>=1": lambda d: (d["n_vencidas_sin_pago"] >= 1).astype(int),
    "intereses_mora_en_factura": lambda d: d["intereses_mora_en_factura"].astype(int),
    "tasa_mora_conocida>=0.5": lambda d: (d["tasa_mora_conocida"].fillna(0) >= 0.5).astype(int),
}
SUBCONJUNTOS = {"todos": lambda d: d, "sin_H15": lambda d: d[d["id_service"] != "H15"]}


def modelo(c: float, peso: str | None):
    return make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                         LogisticRegression(C=c, class_weight=peso, max_iter=1000, random_state=SEED))


def metricas(y, prob=None, pred=None) -> dict:
    y = np.asarray(y).astype(int)
    out = {"n": int(len(y)), "moras": int(y.sum())}
    if len(y) == 0:
        return out
    if pred is not None:
        out["precision"] = float(precision_score(y, pred, zero_division=0))
        out["recall"] = float(recall_score(y, pred, zero_division=0))
        out["alertas"] = int(np.sum(pred))
    if prob is not None and y.sum() > 0 and y.sum() < len(y):
        out["pr_auc"] = float(average_precision_score(y, prob))
        out["brier"] = float(brier_score_loss(y, np.clip(prob, 0, 1)))
    out["prevalencia"] = float(y.mean())
    return out


def mejor_umbral(y, prob) -> float:
    """Umbral que maximiza F1 en validación (empates: el más alto)."""
    mejor, f1m = 0.5, -1
    for u in np.unique(np.round(prob, 4)):
        pred = prob >= u
        p = precision_score(y, pred, zero_division=0)
        r = recall_score(y, pred, zero_division=0)
        f1 = 0 if p + r == 0 else 2 * p * r / (p + r)
        if f1 > f1m or (f1 == f1m and u > mejor):
            mejor, f1m = float(u), f1
    return mejor


def seleccionar(d: pd.DataFrame) -> tuple[dict, pd.DataFrame, pd.DataFrame]:
    """Elige modelo y regla con train -> val. Devuelve (config, tabla de candidatos, predicciones val)."""
    tr = entrenamiento_para(d, "val")
    va = d[d["bloque"] == "val"]
    filas = []
    for nombre, cols in CONJUNTOS.items():
        for c in [0.1, 1.0]:
            for peso in [None, "balanced"]:
                m = modelo(c, peso).fit(tr[cols], tr["mora"].astype(int))
                p = m.predict_proba(va[cols])[:, 1]
                filas.append({"conjunto": nombre, "C": c, "peso": peso or "ninguno", "n_variables": len(cols),
                              **metricas(va["mora"], prob=p)})
    cand = pd.DataFrame(filas).sort_values(["pr_auc", "n_variables", "C"], ascending=[False, True, True])
    elegido = cand.iloc[0]
    cols = CONJUNTOS[elegido["conjunto"]]
    peso = None if elegido["peso"] == "ninguno" else elegido["peso"]
    m = modelo(elegido["C"], peso).fit(tr[cols], tr["mora"].astype(int))
    p = m.predict_proba(va[cols])[:, 1]
    umbral = mejor_umbral(va["mora"].astype(int).to_numpy(), p)

    reglas = []
    for nombre, regla in REGLAS.items():
        pred = regla(va)
        mt = metricas(va["mora"], prob=pred.to_numpy().astype(float), pred=pred)
        pr, rc = mt["precision"], mt["recall"]
        reglas.append({"regla": nombre, **mt, "f1": 0 if pr + rc == 0 else 2 * pr * rc / (pr + rc)})
    reglas = pd.DataFrame(reglas).sort_values("f1", ascending=False)

    config = {
        "variables": cols, "conjunto": elegido["conjunto"], "C": float(elegido["C"]),
        "peso_clases": elegido["peso"], "umbral": umbral, "regla_simple": reglas.iloc[0]["regla"],
        "subconjuntos_test": list(SUBCONJUNTOS), "criterio_seleccion": "max PR-AUC en val; umbral = max F1 en val",
        "val": metricas(va["mora"], prob=p, pred=(p >= umbral).astype(int)),
    }
    pred_val = va[["bill_key", "id_service", "date", "mora"]].assign(prob=p, origen="val (modelo entrenado con train)")
    return config, pd.concat([cand.assign(tipo="modelo"), reglas.assign(tipo="regla")], ignore_index=True), pred_val


def _huella(config: dict) -> str:
    base = {k: v for k, v in config.items() if k not in ("congelado_en", "huella")}
    return hashlib.sha256(json.dumps(base, sort_keys=True, default=str).encode()).hexdigest()[:16]


def congelar(config: dict, ruta: Path) -> dict:
    huella = _huella(config)
    previo = json.loads(Path(ruta).read_text(encoding="utf-8")) if Path(ruta).exists() else {}
    # Si la configuración no cambió, se conserva la hora en que ya estaba congelada
    cuando = previo.get("congelado_en") if previo.get("huella") == huella else None
    config = dict(config, huella=huella, congelado_en=cuando or pd.Timestamp.now().isoformat(timespec="seconds"))
    Path(ruta).parent.mkdir(parents=True, exist_ok=True)
    Path(ruta).write_text(json.dumps(config, indent=2, default=str), encoding="utf-8")
    return config


def evaluar_test(d: pd.DataFrame, ruta_config: Path, ruta_resultado: Path, bootstrap: int = 1000) -> dict:
    config = json.loads(Path(ruta_config).read_text(encoding="utf-8"))
    if Path(ruta_resultado).exists():
        previo = json.loads(Path(ruta_resultado).read_text(encoding="utf-8"))
        if previo.get("huella") == config["huella"]:
            previo["reutilizado"] = True
            return previo
    cols = config["variables"]
    tr = entrenamiento_para(d, "test")
    te = d[d["bloque"] == "test"].copy()
    peso = None if config["peso_clases"] == "ninguno" else config["peso_clases"]
    m = modelo(config["C"], peso).fit(tr[cols], tr["mora"].astype(int))
    te["prob"] = m.predict_proba(te[cols])[:, 1]
    te["pred_modelo"] = (te["prob"] >= config["umbral"]).astype(int)
    te["pred_regla"] = REGLAS[config["regla_simple"]](te)
    res = {"huella": config["huella"], "entrenado_con_filas": len(tr), "evaluado_en": pd.Timestamp.now().isoformat(timespec="seconds")}
    rng = np.random.default_rng(SEED)
    for nombre, sub in SUBCONJUNTOS.items():
        s = sub(te)
        y = s["mora"].astype(int)
        res[nombre] = {
            "modelo": metricas(y, prob=s["prob"].to_numpy(), pred=s["pred_modelo"]),
            "regla": metricas(y, prob=s["pred_regla"].to_numpy().astype(float), pred=s["pred_regla"]),
        }
        # Intervalo bootstrap de la diferencia de PR-AUC (modelo - regla), remuestreando facturas
        difs = []
        idx = np.arange(len(s))
        for _ in range(bootstrap):
            b = rng.choice(idx, len(idx), replace=True)
            yb = y.to_numpy()[b]
            if 0 < yb.sum() < len(yb):
                difs.append(average_precision_score(yb, s["prob"].to_numpy()[b])
                            - average_precision_score(yb, s["pred_regla"].to_numpy()[b]))
        res[nombre]["dif_pr_auc_ic90"] = [float(np.percentile(difs, 5)), float(np.percentile(difs, 95))]
    res["predicciones"] = te[["bill_key", "id_service", "date", "mora", "prob", "pred_modelo", "pred_regla"]] \
        .assign(date=lambda x: x["date"].astype(str)).to_dict("records")
    Path(ruta_resultado).write_text(json.dumps(res, indent=2, default=str), encoding="utf-8")
    res["reutilizado"] = False
    return res


def tabla_test(res: dict) -> pd.DataFrame:
    filas = []
    for sub in SUBCONJUNTOS:
        for quien in ["modelo", "regla"]:
            filas.append({"subconjunto": sub, "quien": quien, **res[sub][quien]})
    return pd.DataFrame(filas)


def modelo_final(d: pd.DataFrame, config: dict):
    """Modelo para el scoring final: todas las etiquetas conocidas al corte (no evaluado fuera de muestra)."""
    tr = d[d["mora"].notna()]
    peso = None if config["peso_clases"] == "ninguno" else config["peso_clases"]
    return modelo(config["C"], peso).fit(tr[config["variables"]], tr["mora"].astype(int)), len(tr)


def coeficientes(m, cols) -> pd.DataFrame:
    lr = m[-1]
    return pd.DataFrame({"variable": cols, "coef_estandarizado": lr.coef_[0]}).sort_values(
        "coef_estandarizado", key=np.abs, ascending=False)
