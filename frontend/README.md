# RITMO · app web

Inteligencia energética del hogar (Hackatón EPM). Dos roles: **Cliente** (su hogar, H11 de ejemplo) y **EPM** (los 22 hogares). Una sola app adaptable: menú lateral en PC (≥ 1024 px) y barra inferior en celular, con las mismas opciones.

Vite + React 18 + TypeScript, CSS Modules con tokens, gráficos en SVG propio y GSAP solo para la firma.

## Correrlo

```bash
npm i
npm run dev        # http://localhost:5173
```

Otros comandos:

| Comando                                  | Qué hace                                          |
| ---------------------------------------- | ------------------------------------------------- |
| `npm run build`                          | Revisa tipos y genera `dist/`                     |
| `npm test`                               | Pruebas con Vitest y Testing Library              |
| `npm run lint`                           | ESLint con reglas de accesibilidad (`jsx-a11y`)   |
| `npm run format`                         | Prettier                                          |
| `npm run datos -- <carpeta-con-los-csv>` | Regenera `src/data/*.json` desde los CSV del reto |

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

## Dónde reemplazar los datos

1. **Con los CSV del reto:** pon `consumos.csv`, `facturas.csv`, `cuentas.csv`, `dias_mora.csv`, `fecha_pago.csv` y `portafolio.csv` en una carpeta y corre:
   ```bash
   npm run datos -- ../data/raw
   ```
   Si existe `../outputs/tabla_ice.csv`, la probabilidad de mora sale del modelo del notebook (`prob_mora_final`). Si no, se estima con el historial de pagos. Para otra ruta, agrega `--mora <archivo>`.
2. **Con el modelo real del equipo:** genera `src/data/hogares.json`, `sistema.json` y `portafolio.json` con la forma de `src/domain/types.ts`. Ningún componente lee los JSON directo: todo pasa por `src/services/`.
3. **Con un back:** cambia solo `src/services/datos.ts` (y aplica el filtro del rol Cliente en el servidor, ver ADR 006).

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
- 007 Cálculos fuera del front
- 008 Chat determinista
- 009 Una sola navegación
- 010 PDF con impresión
- 011 GSAP solo en la firma
- 012 Supuestos

Lo que falta del diseño está en [`docs/pendientes-diseno.md`](docs/pendientes-diseno.md).
