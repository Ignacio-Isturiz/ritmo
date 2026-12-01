import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings, get_settings  # noqa: E402
from app.main import create_app  # noqa: E402

BOM = "﻿"


def _csv(ruta: Path, texto: str) -> None:
    ruta.write_text(BOM + texto.strip() + "\n", encoding="utf-8")


@pytest.fixture
def outputs(tmp_path: Path) -> Path:
    _csv(tmp_path / "tabla_ice.csv", """
id_service,ICE,banda,segmento,sub_permanente,sub_punta,sub_intensidad,sub_reactiva,sub_pago,ice_p5,ice_p95,prob_mora_final,prob_fuera_muestra_media,facturas_fuera_muestra,kwh_dia,autogeneracion,puesto
H02,40.0,medio,consumo bajo · reactiva alta,15.0,100.0,95.2,0.0,35.0,33.6,61.6,0.65,0.391,7,3.43,False,2
H01,70.0,bueno,consumo bajo · permanente alto,,81.0,100.0,66.7,65.9,60.0,76.3,0.341,,,2.27,True,1
""")
    _csv(tmp_path / "receta.csv", """
id_service,prioridad,codigo,confianza,evidencia,producto
H01,2,PREPAGO,media,ev2,Energía prepago
H01,1,EFICIENCIA,alta,ev1,Eficiencia energética
""")
    _csv(tmp_path / "plan_nino.csv", """
id_service,kwh_mes,ahorro_eficiencia_kwh_mes,ahorro_conducta_kwh_mes,ahorro_total_kwh_mes,ahorro_pesos_mes,movible_fuera_punta_kwh_mes,ahorro_pesos_por_mover,alza_sin_plan_pesos_mes,alza_con_plan_pesos_mes
H01,68.1,8.6,1.2,9.9,8706.4,0.0,0.0,7824.4,-882.0
""")
    _csv(tmp_path / "riesgo_alza.csv", """
id_service,escenario_alza,alza,factura_ref,aumento_mes,factura_proyectada,mayor_pagada_a_tiempo,supera_capacidad,prob_mora_alta,en_riesgo,riesgo_agravado
H01,alto,0.3,48870.77,10000,58870.77,55883.5,True,True,True,True
H01,bajo,0.05,48870.77,2608.1,51478.9,55883.5,False,True,False,False
""")
    _csv(tmp_path / "impacto_escenarios.csv", """
escenario,punta,hogares_eficiencia,hogares_mover,ahorro_eficiencia_kwh_ano,ahorro_conducta_kwh_ano,movido_kwh_ano,energia_cambia_al_mover_kwh,kw_punta_base_media,kw_evitados_ahorro_media,kw_evitados_mover_media,kw_evitados_total_p95,max_total_kw_antes,max_total_kw_despues,hora_max_despues,ahorro_total_mwh_ano,gwh_ahorrados_ano,mw_evitados_punta_media
medio,18-21 h,4,7,192.3,309.1,54.2,0.0,5.81,0.073,0.05,0.16,9.56,9.35,20,0.501,0.0005,0.00012
""")
    return tmp_path


@pytest.fixture
def client(outputs: Path) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(outputs_dir=outputs, max_page_size=1)
    return TestClient(app)
