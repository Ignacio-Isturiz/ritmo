"""Acceso a los resultados por hogar (tabla_ice, receta, plan_nino, riesgo_alza)."""
from pathlib import Path

from app.modules.hogares.api.schemas import HogarDetalle, HogarResumen, PlanNino, Recomendacion, RiesgoAlza, Subindices
from app.shared.csv_store import booleano, entero, leer, num


class HogaresRepository:
    def __init__(self, outputs_dir: Path):
        self.dir = outputs_dir

    @staticmethod
    def _resumen(f: dict[str, str]) -> HogarResumen:
        return HogarResumen(
            id_service=f["id_service"], ice=float(f["ICE"]), banda=f["banda"], segmento=f["segmento"],
            puesto=int(f["puesto"]), ice_p5=float(f["ice_p5"]), ice_p95=float(f["ice_p95"]),
            prob_mora_final=num(f.get("prob_mora_final")), kwh_dia=float(f["kwh_dia"]),
            autogeneracion=booleano(f["autogeneracion"]),
        )

    def listar(self, banda: str | None, limit: int, offset: int) -> tuple[list[HogarResumen], int]:
        filas = sorted(leer(self.dir / "tabla_ice.csv"), key=lambda f: int(f["puesto"]))
        if banda:
            filas = [f for f in filas if f["banda"] == banda]
        return [self._resumen(f) for f in filas[offset:offset + limit]], len(filas)

    def detalle(self, id_service: str) -> HogarDetalle | None:
        fila = next((f for f in leer(self.dir / "tabla_ice.csv") if f["id_service"] == id_service), None)
        if fila is None:
            return None
        recs = [Recomendacion(prioridad=int(r["prioridad"]), codigo=r["codigo"], producto=r["producto"],
                              confianza=r["confianza"], evidencia=r["evidencia"])
                for r in leer(self.dir / "receta.csv") if r["id_service"] == id_service]
        p = next((r for r in leer(self.dir / "plan_nino.csv") if r["id_service"] == id_service), None)
        plan = None if p is None else PlanNino(
            kwh_mes=float(p["kwh_mes"]), ahorro_eficiencia_kwh_mes=float(p["ahorro_eficiencia_kwh_mes"]),
            ahorro_conducta_kwh_mes=float(p["ahorro_conducta_kwh_mes"]),
            ahorro_total_kwh_mes=float(p["ahorro_total_kwh_mes"]), ahorro_pesos_mes=entero(p["ahorro_pesos_mes"]) or 0,
            movible_fuera_punta_kwh_mes=float(p["movible_fuera_punta_kwh_mes"]),
            alza_sin_plan_pesos_mes=entero(p["alza_sin_plan_pesos_mes"]) or 0,
            alza_con_plan_pesos_mes=entero(p["alza_con_plan_pesos_mes"]) or 0,
        )
        riesgo = sorted(
            (RiesgoAlza(escenario=r["escenario_alza"], alza=float(r["alza"]), factura_ref=entero(r["factura_ref"]),
                        factura_proyectada=entero(r["factura_proyectada"]),
                        mayor_pagada_a_tiempo=entero(r["mayor_pagada_a_tiempo"]),
                        en_riesgo=booleano(r["en_riesgo"]), riesgo_agravado=booleano(r["riesgo_agravado"]))
             for r in leer(self.dir / "riesgo_alza.csv") if r["id_service"] == id_service),
            key=lambda r: r.alza)
        return HogarDetalle(
            **self._resumen(fila).model_dump(),
            subindices=Subindices(**{k: num(fila.get(f"sub_{k}"))
                                     for k in ["permanente", "pago", "punta", "intensidad", "reactiva"]}),
            prob_fuera_muestra_media=num(fila.get("prob_fuera_muestra_media")),
            facturas_fuera_muestra=entero(fila.get("facturas_fuera_muestra")),
            recomendaciones=sorted(recs, key=lambda r: r.prioridad), plan_nino=plan, riesgo_alza=riesgo,
        )
