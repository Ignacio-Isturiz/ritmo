from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.config import Settings, get_settings
from app.modules.hogares.api.schemas import HogarDetalle, PaginaHogares
from app.modules.hogares.infrastructure.repository import HogaresRepository

router = APIRouter(prefix="/hogares", tags=["hogares"])


def get_repo(settings: Annotated[Settings, Depends(get_settings)]) -> HogaresRepository:
    return HogaresRepository(settings.outputs_dir)


@router.get("", response_model=PaginaHogares, summary="Tabla ICE paginada, ordenada por puesto")
def listar_hogares(
    repo: Annotated[HogaresRepository, Depends(get_repo)],
    settings: Annotated[Settings, Depends(get_settings)],
    banda: Literal["bueno", "medio", "atención"] | None = None,
    limit: Annotated[int, Query(ge=1)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PaginaHogares:
    limit = min(limit, settings.max_page_size)
    items, total = repo.listar(banda, limit, offset)
    return PaginaHogares(items=items, total=total, limit=limit, offset=offset)


@router.get("/{id_service}", response_model=HogarDetalle, summary="Ficha completa de un hogar")
def detalle_hogar(id_service: str, repo: Annotated[HogaresRepository, Depends(get_repo)]) -> HogarDetalle:
    hogar = repo.detalle(id_service)
    if hogar is None:
        raise HTTPException(status_code=404, detail=f"No existe el hogar {id_service}")
    return hogar
