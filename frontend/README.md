# RITMO · app web

Inteligencia energética del hogar (Hackatón EPM). Dos roles: **Cliente** (el hogar que se elija en la demo; H11 por defecto) y **EPM** (los 22 hogares). Una sola app adaptable: menú lateral en PC (≥ 1024 px) y barra inferior en celular, con las mismas opciones.

Vite + React 18 + TypeScript, CSS Modules con tokens, gráficos en SVG propio y GSAP solo para la firma.

## Correrlo

```bash
npm i
npm run dev        # http://localhost:5173
```

Otros comandos:

| Comando                                  | Qué hace                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm run build`                          | Revisa tipos y genera `dist/`                                                         |
| `npm test`                               | Pruebas con Vitest y Testing Library                                                  |
| `npm run lint`                           | ESLint con reglas de accesibilidad (`jsx-a11y`)                                       |
| `npm run format`                         | Prettier                                                                              |
| `npm run datos -- <carpeta-con-los-csv>` | Regenera `src/data/*.json` con las salidas del notebook y los descriptivos de los CSV |

Con Docker, desde la raíz del repositorio: `docker compose up --build` y abrir http://localhost:8080.

## Estructura

```
src/
  app/          router, AppShell (menú lateral y barra inferior), RoleProvider, marco de página y estados
  config/       nav.ts (única fuente del menú), routes.ts, tabs.ts (subsecciones)
  styles/       tokens.css (colores, 3 tamaños de letra, radios 20/12/8/4), base.css
  ui/           primitivas sin datos: Card, Button, Chip, Tabs, Ticks, Icon, Glyph, Cifra, EmptyState, Skeleton…
  charts/       SVG propios: LineChart, Bars, HourStrip, Heatmap, Scatter, CorrelationMatrix, NotaTermometro, RhythmLines
  features/
    hogar/      House3D, EscenaHogar (casa por hora), lecturas de consumo
    barrio/     Barrio3D y su geometría isométrica
    ice/        nota, subíndices, bandas, filtro de la Tabla ICE
    nilm/       pistas y confianza
    plan/       pasos del plan con su evidencia
    recibo/     recibo explicado e historial de pagos
    nino/       piezas de El Niño
    prioridades/
    reportes/   Excel, CSV y hojas imprimibles (PDF)
    chat/       ChatPanel, intents.ts, responder.ts
  domain/       tipos (contrato de datos), formatos es-CO, simuladorCliente.ts, simuladorNino.ts
  services/     clienteService (solo su hogar, sin mora), epmService, carga de datos
  data/         JSON generado por scripts/build-data.ts
  pages/        una pantalla por ruta; solo compone features y ui
  assets/       logo, íconos, glifos, casa, barrio y firma (no se redibujan)
scripts/        build-data.ts: ETL de CSV a JSON
docs/           decisiones (ADR) y pendientes de diseño
```

## Chat

«Pregúntale a Ritmo» usa `POST /api/v1/chat` del backend (en desarrollo, Vite reenvía `/api` al puerto 8000).
Muestra la respuesta en vivo, gráficas, ilustraciones e informes que se descargan en Excel o se guardan en PDF
con el diálogo de impresión. Sin backend o sin clave, responde el motor básico de reglas y lo avisa.

## De dónde salen los datos

El análisis es el del notebook del equipo (`notebooks/` + `pipeline/` → `outputs/`). Esta app no lo recalcula:

- **Del notebook:** ICE y subíndices, segmentos, pistas NILM, probabilidad de mora, receta de productos, plan El Niño, impacto y riesgo por alza. Se lee de `outputs/`, `models/mora_config.json` y `pipeline/supuestos.py`.
- **De los CSV del reto, solo lo descriptivo:** perfil de 24 h, semana típica, consumo mes a mes, recibos y pagos.

Para regenerar `src/data/*.json` después de correr el notebook:

```bash
npm run datos -- <carpeta-con-los-csv-del-reto>
```

El script valida los archivos y falla con un mensaje claro si falta alguno o si cambió su formato. Los componentes no leen los JSON directo: todo pasa por `src/services/`. Para conectar un back, cambia solo `src/services/datos.ts` y aplica el filtro del rol Cliente en el servidor (ADR 006).

## Reglas del reto que aplica el código

- El cliente nunca recibe otros hogares ni su probabilidad de mora. Lo verifica `services/clienteService.test.ts`.
- Los ahorros siempre dicen «estimación, no promesa». No hay contratación de productos.
- Nada de aparatos, marcas, ubicación ni mapas: el barrio agrupa por forma de consumo.
- Los informes dicen «no es factura oficial». Sin logos de EPM.

## Decisiones

En [`docs/decisiones/`](docs/decisiones/):

- 001 Vite + React + TS
- 002 Organización por dominio
- 003 CSS Modules + tokens
- 004 Gráficos en SVG propio
- 005 Sin estado global
- 006 Rol en la capa de servicios
- 007 El análisis viene del notebook
- 008 Chat determinista
- 009 Una sola navegación
- 010 PDF con impresión
- 011 GSAP solo en la firma
- 012 Supuestos
- 013 Chat con IA

Lo que falta del diseño está en [`docs/pendientes-diseno.md`](docs/pendientes-diseno.md).
