# Ritmo

Análisis de consumo eléctrico, mora y recomendaciones para 22 hogares, con una app web para consultarlo.

- `notebooks/` + `pipeline/`: el análisis (Python). Genera los resultados en `outputs/`.
- `backend/`: API FastAPI de solo lectura sobre `outputs/`.
- `frontend/`: app web RITMO (Vite + React + TS), roles Cliente y EPM. Lee JSON generados desde los CSV del reto (`frontend/scripts/build-data.ts`); ver [`frontend/README.md`](frontend/README.md).

## Entregables (dónde está cada uno)

| # | Entregable | Dónde |
|---|---|---|
| 1 | Pitch en YouTube | enlace: _(pendiente de pegar aquí)_ |
| 2 | Tabla del ICE | [`outputs/tabla_ice.csv`](outputs/tabla_ice.csv) · en la app: *Hogares* |
| 3 | Ficha por cliente | [`outputs/fichas_clientes.md`](outputs/fichas_clientes.md) · en la app: clic en un hogar |
| 4 | Aporte ante El Niño | [`outputs/impacto_escenarios.csv`](outputs/impacto_escenarios.csv), [`outputs/riesgo_alza.csv`](outputs/riesgo_alza.csv), [`outputs/plan_nino.csv`](outputs/plan_nino.csv) · en la app: *Impacto* |
| 5 | Notebook | [`notebooks/ritmo_analisis.ipynb`](notebooks/ritmo_analisis.ipynb) |
| 6 | Dashboard | `frontend/` · `cd frontend && npm i && npm run dev` (o `docker compose up --build` → http://localhost:8080) |

Resumen de resultados y límites: [`outputs/resumen.md`](outputs/resumen.md) · Decisiones con su motivo: [`outputs/decisiones.md`](outputs/decisiones.md).

## Dónde está el código de cada paso del notebook

| Paso | Código en `pipeline/` |
|---|---|
| Calidad de datos | `quality.py` |
| ETL | `etl.py` |
| Variables | `features.py` |
| NILM (pistas de uso) | `nilm.py` |
| Split temporal | `split.py` |
| Modelos (perfiles y mora) | `models/segmentation.py`, `models/delinquency.py` |
| Scoring (ICE) | `scoring.py` |
| Receta e impacto | `recommend.py`, `impact.py` |
| Supuestos | `supuestos.py` |

Pruebas en `tests/`.

## Levantar la app con Docker

Requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/) encendido.

```powershell
docker compose up --build
```

- App: http://localhost:8080
- API y documentación: http://localhost:8000/docs

Para detenerla: `Ctrl + C` y luego `docker compose down`.

La app muestra los resultados que ya están en `outputs/`. Si se vuelve a ejecutar el notebook, basta con recargar la página:
la carpeta está montada en el contenedor del backend.

## Volver a generar los resultados (opcional)

Necesita los CSV originales en `data/raw/` (no están en el repositorio).

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m jupyter nbconvert --to notebook --execute --inplace notebooks/ritmo_analisis.ipynb
```

## Desarrollo sin Docker

Ver `backend/README.md` y `frontend/README.md`.
