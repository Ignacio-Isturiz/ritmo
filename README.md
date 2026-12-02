# Ritmo

Inteligencia energética del hogar (Hackatón EPM): perfiles de consumo, probabilidad de mora, pistas de uso (NILM estimado), un puntaje 0-100 (ICE), recomendaciones de productos y un plan ante El Niño para **22 hogares**, con una app web para consultarlo.

## 🚀 Levantar la app (para jurados)

Solo se necesita **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** instalado y encendido. No hace falta Python, Node, los datos originales ni ninguna clave.

**1. Descargar el proyecto**

```powershell
git clone https://github.com/Ignacio-Isturiz/ritmo.git
```

```powershell
cd ritmo
```

Sin Git: en GitHub, **Code → Download ZIP**, descomprimir y abrir una terminal en esa carpeta (la que tiene `docker-compose.yml`).

**2. Encender**

```powershell
docker compose up --build
```

La primera vez tarda varios minutos y necesita internet (descarga imágenes y librerías). Está lista cuando los registros dejan de avanzar y aparecen `backend` y `frontend` en marcha.

**3. Abrir**

| Qué | Dirección |
|---|---|
| **App** | http://localhost:8080 |
| API y su documentación | http://localhost:8000/docs |

**Para apagar:** `Ctrl + C` en la terminal y luego:

```powershell
docker compose down
```

### Recorrido sugerido

Al abrir la app se elige un rol (es una demo: no hay inicio de sesión).

| Rol | Qué ver |
|---|---|
| **EPM** | *Panel* → *Hogares / ICE* (clic en un hogar abre su ficha) → *El Niño* (simulador) → *Prioridades* → *Análisis* → *Reportes* (Excel, CSV y PDF) |
| **Cliente** (H11 por defecto) | *Inicio* → *Consumo* y sus pistas → *Mi plan / El Niño* → *Recibo* y pagos → *Mi nota* → *Mi informe* (PDF) |

En el celular, o con la ventana angosta, las últimas opciones están en el botón **Más**.

### Si algo falla

| Síntoma | Solución |
|---|---|
| `error during connect` o `Cannot connect to the Docker daemon` | Abrir Docker Desktop, esperar a que diga que está corriendo y repetir. |
| `port is already allocated` (8080 u 8000) | Cerrar el programa que usa el puerto, o en `docker-compose.yml` cambiar el número del medio (por ejemplo `127.0.0.1:8081:80`) y abrir ese puerto. |
| La descarga se corta durante la construcción | Repetir `docker compose up --build`: continúa con lo ya descargado. |
| La página no carga | `docker compose ps` muestra el estado y `docker compose logs backend` el detalle del error. |
| El chat avisa que responde con el modo básico | Es lo esperado sin clave. Ver la sección siguiente. |

### Chat con IA (opcional)

«Pregúntale a Ritmo» funciona sin configurar nada con un **motor básico de reglas**, y la app lo avisa. Para el chat con IA (API de Claude) hacen falta dos cosas:

1. **Los datos procesados** (`data/interim` y `data/processed`), que no están en el repositorio. Se generan con los CSV originales: ver [Volver a generar los resultados](#volver-a-generar-los-resultados-opcional).
2. **Una clave de Anthropic.** En la raíz del proyecto, abrir el archivo `.env` (o crearlo):

   ```powershell
   notepad .env
   ```

   y escribir esta línea con la clave:

   ```
   ANTHROPIC_API_KEY=tu-clave
   ```

Después, volver a ejecutar `docker compose up --build`.

> Con el chat con IA, la pregunta y los datos consultados se envían a la API de Claude, que cobra por uso. Es el único envío de datos a un servicio externo. El archivo `.env` no se sube al repositorio.

## Entregables

| # | Entregable | Dónde |
|---|---|---|
| 1 | Pitch en YouTube | enlace: _(pendiente de pegar aquí)_ |
| 2 | Tabla del ICE | [`outputs/tabla_ice.csv`](outputs/tabla_ice.csv) · en la app: *Hogares / ICE* |
| 3 | Ficha por cliente | [`outputs/fichas_clientes.md`](outputs/fichas_clientes.md) · en la app: clic en un hogar |
| 4 | Aporte ante El Niño | [`impacto_escenarios.csv`](outputs/impacto_escenarios.csv), [`riesgo_alza.csv`](outputs/riesgo_alza.csv), [`plan_nino.csv`](outputs/plan_nino.csv), [`nino_resumen.csv`](outputs/nino_resumen.csv) · en la app: *El Niño* |
| 5 | Notebook | [`notebooks/ritmo_analisis.ipynb`](notebooks/ritmo_analisis.ipynb) (ya ejecutado: se puede leer directo en GitHub) |
| 6 | Dashboard | [`frontend/`](frontend/README.md) · `docker compose up --build` → http://localhost:8080 |

Más detalle: [resumen de resultados y límites](outputs/resumen.md) · [decisiones con su motivo](outputs/decisiones.md) · [calidad de datos](outputs/calidad_datos.md) · [correlaciones](outputs/correlaciones.png).

## Resultados principales

| Tema | Resultado |
|---|---|
| Datos | 22 hogares con consumo horario; ventana común 2025-10-24 a 2026-09-27. |
| Perfiles | No hay grupos estables: el segmento es una regla descriptiva (nivel de consumo y rasgo NILM). Hay 2 ritmos diarios estables (de día y de noche), que explican el 27 % de la variación entre días. |
| Consumo permanente | Mediana de 0,105 kW por hogar (54 % del consumo diario), estimación. |
| NILM (estimación) | 113 pistas de patrón, 25 con confianza alta. No identifica aparatos ni marcas. |
| Mora (test: 86 facturas, 26 moras) | Modelo: PR-AUC 0,58, precisión 0,38, recall 0,81, Brier 0,189. Regla simple: PR-AUC 0,51, precisión 0,83, recall 0,38. **La diferencia en PR-AUC no es concluyente.** |
| ICE (0-100) | De 32,8 a 76,2: 8 hogares en banda bueno, 12 en medio y 2 en atención. |
| Receta | 32 recomendaciones; hasta 3 productos por hogar, con evidencia. |
| Impacto (escenario medio) | 1,23 MWh/año de ahorro (0,00123 GWh) y 0,207 kW (0,00021 MW) evitados en la punta de 18 a 21 h. |
| Riesgo ante un alza del 15 % | 9 hogares en riesgo. |
| Plan El Niño por usos (estimado, si todos cumplen) | 248 kWh/mes de ahorro (7,5 %), 0,41 kW evitados en punta y los hogares en riesgo pasan de 9 a 4. |

**Límites:** son 22 hogares y cerca de un año, así que todo describe a este grupo y no se extrapola. Las métricas de mora tienen mucha incertidumbre y sus probabilidades sirven para ordenar, no como porcentaje exacto. Los ahorros son estimaciones, no promesas. La lista completa está en [`outputs/resumen.md`](outputs/resumen.md).

## Cómo está construido

```
CSV originales (data/raw) → notebook + pipeline/ → outputs/ y models/ → backend y frontend
```

| Carpeta | Qué es |
|---|---|
| `notebooks/` + `pipeline/` | El análisis en Python. Genera `outputs/`. |
| `backend/` | API FastAPI de solo lectura y el chat. Ver [`backend/README.md`](backend/README.md). |
| `frontend/` | App web (React + Vite + TypeScript). Ver [`frontend/README.md`](frontend/README.md). |
| `tests/` | Pruebas del análisis: ETL, cruces y fugas de información. |
| `outputs/`, `models/` | Resultados y configuración del modelo, incluidos en el repositorio. |
| `data/` | Datos originales y procesados. **No se suben.** |

Las pantallas de la app leen los archivos de `frontend/src/data/`, generados a partir de `outputs/` y de los CSV originales. La API y el chat leen `outputs/` directamente.

| Paso del notebook | Código en `pipeline/` |
|---|---|
| 1 Calidad de datos | `load.py`, `quality.py` |
| 2 ETL | `etl.py` |
| 3 Exploración | `explore.py` |
| 4 Variables | `features.py` |
| 5 NILM (pistas y categorías de uso) | `nilm.py`, `desagregacion.py` |
| 6 Split temporal | `split.py` |
| 7 Modelos (perfiles y mora) | `models/segmentation.py`, `models/delinquency.py` |
| 8 Scoring (ICE) | `scoring.py` |
| 9 Receta e impacto | `recommend.py`, `impact.py`, `fichas.py` |
| 10 Conclusiones y límites | `decisiones.py` |
| Supuestos y escenarios | `supuestos.py` |

## Volver a generar los resultados (opcional)

No hace falta para ver la app. Requiere Python 3.14 y los seis CSV originales en `data/raw/`: `consumos.csv`, `cuentas.csv`, `dias_mora.csv`, `facturas.csv`, `fecha_pago.csv` y `portafolio.csv`.

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

```powershell
.venv\Scripts\python.exe -m jupyter nbconvert --to notebook --execute --inplace notebooks/ritmo_analisis.ipynb
```

El notebook corre de principio a fin en unos 4 minutos (en el equipo de desarrollo), con semilla fija.

Solo si cambiaron los resultados, actualizar las pantallas de la app (requiere Node 24) y reconstruir:

```powershell
cd frontend
```

```powershell
npm run datos -- ../data/raw
```

```powershell
cd ..
```

```powershell
docker compose up --build
```

## Pruebas

Análisis y backend (con el `.venv` anterior):

```powershell
.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
```

```powershell
.venv\Scripts\python.exe -m pytest tests
```

```powershell
cd backend; ..\.venv\Scripts\python.exe -m pytest; cd ..
```

App web:

```powershell
cd frontend; npm ci; npm test; cd ..
```

## Desarrollo sin Docker

Ver [`backend/README.md`](backend/README.md) y [`frontend/README.md`](frontend/README.md).

## Privacidad y seguridad

- EPM aprobó usar estos datos con esta herramienta. Los datos originales y la clave no se suben al repositorio ni entran en las imágenes de Docker.
- No hay inicio de sesión: los puertos quedan abiertos solo en el equipo donde se levanta. No publicar sin autenticación.
