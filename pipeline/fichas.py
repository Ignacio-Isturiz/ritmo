"""Fichas por cliente (sección 9): un resumen en Markdown por hogar con todas las piezas."""
from __future__ import annotations

from pathlib import Path

import pandas as pd


def _p(x, d=0):
    return "s/d" if pd.isna(x) else f"{x:.{d}%}"


def ficha(h: str, ice: pd.Series, v: pd.Series, pistas_h: pd.DataFrame, receta_h: pd.DataFrame,
          plan_h: pd.Series, riesgo_h: pd.DataFrame, mora_h: dict) -> str:
    ritmo = "no evaluable (la autogeneración oculta el consumo de día)"
    if pd.notna(ice.get("ritmo_dia")):
        ritmo = f"{ice['perfil_ritmo']}: {ice['ritmo_dia']:.1%} ritmo de día y {1 - ice['ritmo_dia']:.1%} de noche"
        if ice["cambio_ritmo"]:
            ritmo += (f"; cambió de {ice['ritmo_dia_mitad1']:.1%} a {ice['ritmo_dia_mitad2']:.1%} de día entre "
                      "las dos mitades del periodo")
    l = [f"## {h} — ICE {ice['ICE']:.1f} ({ice['banda']}) · puesto {ice['puesto']} de 22", "",
         f"- **Segmento:** {ice['segmento']}",
         f"- **Ritmo diario (NMF):** {ritmo}",
         f"- **ICE con otros pesos razonables:** entre {ice['ice_p5']:.1f} y {ice['ice_p95']:.1f}",
         f"- **Subíndices (0-100, más es mejor):** permanente {ice['sub_permanente']:.0f} · pago {ice['sub_pago']:.0f} · "
         f"punta {ice['sub_punta']:.0f} · intensidad {ice['sub_intensidad']:.0f} · reactiva {ice['sub_reactiva']:.0f}"
         .replace("nan", "s/d"),
         "", "**Consumo (ventana común)**", "",
         f"- {v['kwh_dia']:.2f} kWh/día; consumo permanente {v['consumo_permanente_kw']:.3f} kW "
         f"(mínimo diario {v['minimo_diario_kw']:.2f} kW) = {_p(v['frac_permanente'])} del día",
         f"- En punta: {_p(v['frac_punta'])} del consumo ({v['kwh_punta_dia']:.2f} kWh/día)",
         f"- Conexión: {v['tipo_conexion']}; autogeneración: {'sí' if v['senal_autogeneracion'] else 'no'}",
         "", "**Pistas de uso (NILM, con confianza)**", ""]
    for r in pistas_h.itertuples():
        l.append(f"- {r.pista}: **{r.confianza}** — {r.evidencia}")
    l += ["", "**Mora**", "",
          f"- Facturas etiquetadas: {mora_h['n']} · con mora: {mora_h['moras']}",
          f"- Probabilidad fuera de muestra (val/test): {mora_h['oos']}",
          f"- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): {_p(ice['prob_mora_final'], 1)}",
          "", "**Productos recomendados (máx. 3)**", ""]
    if receta_h.empty:
        l.append("- Ninguno: no hay evidencia suficiente para recomendar un producto.")
    for r in receta_h.itertuples():
        l.append(f"{r.prioridad}. **{r.producto}** (confianza {r.confianza}) — {r.evidencia}")
    l += ["", "**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**", "",
          f"- Ahorrar: {plan_h['ahorro_total_kwh_mes']:.1f} kWh/mes "
          f"(nevera y espera {plan_h['ahorro_base_kwh_mes']:.1f} + resto {plan_h['ahorro_resto_kwh_mes']:.1f}) "
          f"≈ ${plan_h['ahorro_pesos_mes']:,.0f}/mes",
          f"- Mover fuera de punta: {plan_h['movible_fuera_punta_kwh_mes']:.1f} kWh/mes (no baja la factura con tarifa plana)",
          f"- Alza de la factura: ${plan_h['alza_sin_plan_pesos_mes']:,.0f}/mes sin plan vs "
          f"${plan_h['alza_con_plan_pesos_mes']:,.0f}/mes con plan",
          "- Riesgo por alza (factura supera la mayor que pagó a tiempo): "
          + "; ".join(f"{r.escenario_alza} (+{r.alza:.0%}): {'SÍ' if r.en_riesgo else 'no'}" for r in riesgo_h.itertuples()),
          ""]
    return "\n".join(l)


def todas(tabla_ice, variables, pistas, receta, plan, riesgo, facturas, prob_oos) -> str:
    v = variables.set_index("id_service")
    pl = plan.set_index("id_service")
    partes = ["# Fichas por cliente — Ritmo", "",
              "Cada ficha resume ICE, consumo, pistas NILM, mora, productos y plan El Niño.",
              "Los valores de impacto usan supuestos declarados con escenarios (pipeline/supuestos.py).", ""]
    for h in tabla_ice.index:
        et = facturas[(facturas["id_service"] == h) & facturas["mora"].notna()]
        oos = prob_oos[prob_oos["id_service"] == h]
        txt = "sin facturas en val/test" if oos.empty else \
            f"media {oos['prob'].mean():.0%} en {len(oos)} facturas (moras reales: {int(oos['mora'].sum())})"
        partes.append(ficha(h, tabla_ice.loc[h], v.loc[h], pistas[pistas["id_service"] == h],
                            receta[receta["id_service"] == h], pl.loc[h], riesgo[riesgo["id_service"] == h],
                            {"n": len(et), "moras": int(et["mora"].sum()), "oos": txt}))
    return "\n".join(partes)


def guardar(texto: str, ruta: Path) -> Path:
    Path(ruta).parent.mkdir(parents=True, exist_ok=True)
    Path(ruta).write_text(texto, encoding="utf-8")
    return Path(ruta)
