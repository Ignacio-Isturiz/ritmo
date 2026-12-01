from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.shared.csv_store import leer

router = APIRouter(prefix="/impacto", tags=["impacto"])


class EscenarioImpacto(BaseModel):
    escenario: str
    punta: str
    hogares_eficiencia: int
    hogares_mover: int
    ahorro_eficiencia_kwh_ano: float
    ahorro_conducta_kwh_ano: float
    ahorro_total_mwh_ano: float
    gwh_ahorrados_ano: float
    movido_kwh_ano: float
    kw_punta_base_media: float
    kw_evitados_ahorro_media: float
    kw_evitados_mover_media: float
    mw_evitados_punta_media: float


@router.get("", response_model=list[EscenarioImpacto], summary="Impacto simulado por escenario (22 hogares)")
def escenarios(settings: Annotated[Settings, Depends(get_settings)]) -> list[EscenarioImpacto]:
    filas = leer(settings.outputs_dir / "impacto_escenarios.csv")
    return [EscenarioImpacto(**{k: f[k] for k in EscenarioImpacto.model_fields}) for f in filas]
