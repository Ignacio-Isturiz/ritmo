# Ritmo · backend (FastAPI)

API de solo lectura sobre los resultados que genera el notebook en `../outputs/`.
Si cambian los datos, se vuelve a ejecutar el notebook. La única excepción es el chat, que consulta
también `../data/` y reentrena en memoria el modelo de mora ya congelado.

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
| POST | `/chat` | «Pregúntale a Ritmo» en vivo (Server-Sent Events) |

## Chat

1. En el archivo `.env` de la raíz, reemplazar `123` en `ANTHROPIC_API_KEY=123` por la clave.
2. Tener `data/interim`, `data/processed`, `outputs/` y `models/` (los genera el notebook).
3. Reiniciar el servidor.

Petición: `{"rol": "epm" | "cliente", "hogar": "H11", "mensajes": [{"rol": "usuario", "texto": "..."}]}`.
Eventos: `texto` (fragmento), `herramienta`, `bloque` (`grafica`, `ilustracion`, `informe`, `fuente`),
`error` y `fin`.

- **Cifras:** los datos de gráficas y tablas salen de consultas SQL o del modelo, no los escribe la IA.
  El texto libre sí lo redacta la IA: se le exige usar solo lo consultado, pero no es una garantía.
- **Roles:** la base del cliente solo tiene su hogar y no tiene columnas de mora.
- **Límite:** no hay inicio de sesión. El servidor confía en el `rol` que envía la app: no publicar sin
  autenticación.
- **Privacidad y costo:** la pregunta, el esquema y los resultados consultados se envían a la API de Claude,
  que cobra por uso. `id_account` no se carga. Modelo por defecto: `claude-opus-5-5`
  (`RITMO_CHAT_MODEL` para cambiarlo). Si el modelo rechaza una pregunta, la API reintenta con un
  modelo de respaldo.
- **Docker:** `docker compose up --build` lee la clave del `.env` y monta `data/`, `outputs/` y `models/`
  en solo lectura. Los puertos quedan abiertos solo en este equipo porque no hay inicio de sesión.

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
