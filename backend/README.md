# Ritmo · backend (FastAPI)

API de solo lectura sobre los resultados que genera el notebook en `../outputs/`.
No recalcula nada: si cambian los datos, se vuelve a ejecutar el notebook.

## Arrancar

Desde la raíz del proyecto, con el entorno `.venv`:

```powershell
.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --port 8000
```

Documentación interactiva: http://localhost:8000/docs

## Endpoints (`/api/v1`)

| Método | Ruta | Qué devuelve |
|---|---|---|
| GET | `/health` | estado |
| GET | `/hogares?banda=&limit=&offset=` | tabla ICE paginada (máx. 100 por página), ordenada por puesto |
| GET | `/hogares/{id}` | ficha: subíndices, mora, productos, plan El Niño, riesgo por alza |
| GET | `/impacto` | impacto por escenario (22 hogares) |

Errores con formato único: `{"error": {"code": "...", "message": "..."}}`.
Si faltan los CSV de `outputs/`, responde 503 `data_unavailable`.

## Configuración

Variables con prefijo `RITMO_` (ver `.env.example`): `RITMO_OUTPUTS_DIR`, `RITMO_CORS_ORIGINS`, `RITMO_MAX_PAGE_SIZE`.

## Pruebas y lint

```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest
..\.venv\Scripts\python.exe -m ruff check .
```
