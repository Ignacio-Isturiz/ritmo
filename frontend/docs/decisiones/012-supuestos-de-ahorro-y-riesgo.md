# 012 · Supuestos de ahorro, El Niño y riesgo por alza

**Contexto.** Los ahorros son estimaciones. Deben poder explicarse, estar siempre visibles y ser los mismos que usa el notebook.

**Decisión.** Todos los supuestos vienen de `pipeline/supuestos.py` (escenario medio) y se publican en `sistema.json`:

- **Horas punta:** 18, 19 y 20 h, es decir, de 6 a 9 p. m.
- **Conducta:** −5 % del consumo que no es permanente (acción sin compra del plan).
- **Eficiencia energética:** −20 % de la carga permanente.
- **Mover consumo:** Solar comunitaria y Solar + Baterías sacan el 10 % del consumo en punta y lo pasan a la madrugada (0 a 5 h). Mover no ahorra energía.
- **Adopción:** 10 %, 25 % y 50 % según el escenario. Alza de tarifa: +5 %, +15 % y +30 %.
- **Riesgo por alza:** un hogar está en riesgo si su factura con el alza supera la mayor factura que ya pagó a tiempo. Riesgo agravado si además su probabilidad de mora supera el umbral del modelo.

Lo que agrega el front, documentado en pantalla:

- **Pesos del plan:** kWh del notebook × tarifa de energía activa del último recibo. El notebook usa la tarifa con el alza de El Niño; el cliente ve su tarifa actual.
- **Extrapolación del simulador EPM:** efecto por hogar que participa = resultado del escenario medio ÷ (adopción × 22). Luego × participación × hogares elegidos. Con 25 % y 22 hogares da exactamente el resultado del notebook. Para 100.000 o 1.000.000 de hogares es una extrapolación lineal e ilustrativa.
- **Riesgo con plan:** el consumo baja en el ahorro del plan; se usa la misma regla del notebook.
- **Prioridad:** 60 % ahorro del plan + 40 % probabilidad de mora, ambos escalados de 0 a 1. La lista muestra los 8 primeros.

**Alternativas.** Supuestos propios del front: se separarían del notebook.

**Consecuencias.** Si el equipo cambia un supuesto en `pipeline/supuestos.py` y vuelve a correr el notebook, basta con `npm run datos` para que la app lo refleje.
