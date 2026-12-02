# 004 · Gráficos en SVG propio

**Contexto.** El diseño pide medidores de marcas (nunca barras continuas), una tira de 24 horas clicable, mapa de calor, dispersión, matriz de correlación y las líneas de ritmo. Su estilo es muy específico.

**Decisión.** Componentes propios en `src/charts/` (`LineChart`, `Bars`, `StackBar`, `HourStrip`, `Heatmap`, `Scatter`, `CorrelationMatrix`, `NotaTermometro`, `RhythmLines`) y `Ticks` en `ui/`. Se dibujan en píxeles reales con un `ResizeObserver` para que el texto no se deforme.

**Alternativas.** Recharts, Chart.js o D3: más peso, y habría que pelear con sus estilos para lograr marcas de 4 px y radios de 4.

**Consecuencias.** Unas 500 líneas de código propio, sin dependencias. Cada gráfico tiene `role="img"` y una descripción con las cifras.
