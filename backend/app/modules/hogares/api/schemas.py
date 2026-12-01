from pydantic import BaseModel


class HogarResumen(BaseModel):
    id_service: str
    ice: float
    banda: str
    segmento: str
    puesto: int
    ice_p5: float
    ice_p95: float
    prob_mora_final: float | None
    kwh_dia: float
    autogeneracion: bool


class Subindices(BaseModel):
    permanente: float | None
    pago: float | None
    punta: float | None
    intensidad: float | None
    reactiva: float | None


class Recomendacion(BaseModel):
    prioridad: int
    codigo: str
    producto: str
    confianza: str
    evidencia: str


class PlanNino(BaseModel):
    kwh_mes: float
    ahorro_eficiencia_kwh_mes: float
    ahorro_conducta_kwh_mes: float
    ahorro_total_kwh_mes: float
    ahorro_pesos_mes: int
    movible_fuera_punta_kwh_mes: float
    alza_sin_plan_pesos_mes: int
    alza_con_plan_pesos_mes: int


class RiesgoAlza(BaseModel):
    escenario: str
    alza: float
    factura_ref: int | None
    factura_proyectada: int | None
    mayor_pagada_a_tiempo: int | None
    en_riesgo: bool
    riesgo_agravado: bool


class HogarDetalle(HogarResumen):
    subindices: Subindices
    prob_fuera_muestra_media: float | None
    facturas_fuera_muestra: int | None
    recomendaciones: list[Recomendacion]
    plan_nino: PlanNino | None
    riesgo_alza: list[RiesgoAlza]


class PaginaHogares(BaseModel):
    items: list[HogarResumen]
    total: int
    limit: int
    offset: int
