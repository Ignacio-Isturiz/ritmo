# 012 · Supuestos de ahorro, El Niño y riesgo por alza

**Contexto.** Los ahorros son estimaciones. Deben poder explicarse y estar siempre visibles.

**Decisión.** Los supuestos viven en `scripts/build-data.ts`, se publican en `sistema.json` y se muestran en las pantallas.

Ahorro por paso del plan:

- **Desconectar lo que queda en espera:** −20 % del consumo permanente.
- **Eficiencia energética:** otro −20 % del consumo permanente.
- **Alta potencia antes de las 6 p. m.:** −15 % de la demanda en punta. Ese consumo se mueve, no se ahorra.
- **Solar comunitaria o baterías:** 30 % del consumo en punta.
- **Solar:** 50 % del consumo de 9 a. m. a 5 p. m.
- **EPM a tu puerta** (solo con pista de motores de confianza alta): −50 % de la reactiva en exceso, en pesos.
- **Prepago:** con 2 o más facturas con mora abiertas.

Nota, riesgo y prioridad:

- **Nota con plan:** se recalcula el ICE con el hogar mejorado y se limita a +15 puntos, porque el ICE es relativo entre los 22 hogares.
- **Riesgo por alza:** la probabilidad de mora sube 1,5 veces el porcentaje de alza. Con plan, el ahorro compensa el alza en la factura (hasta 35 %). Un hogar está en riesgo desde 30 %.
- **Prioridad:** 60 % ahorro posible + 40 % probabilidad de mora, ambos escalados de 0 a 1. La lista muestra los 8 primeros.

**Alternativas.** Supuestos escondidos dentro de los componentes.

**Consecuencias.** Cualquier cambio se hace en un solo lugar y se ve en el simulador, el informe y el chat.
