# 007 · Cálculos fuera del front; simuladores en el front

**Contexto.** El ICE, los segmentos y la mora deben llegar calculados. El notebook (`outputs/tabla_ice.csv`) usa subíndices distintos a los del diseño: intensidad y pago en vez de similares y regularidad. El equipo decidió calcular desde los CSV del reto con la fórmula del diseño.

**Decisión.** `scripts/build-data.ts` (Node 24, sin dependencias) lee los CSV y escribe `src/data/*.json` con la forma de `src/domain/types.ts`:

- **Variables por hogar:** perfiles de 24 h, kWh/día, consumo permanente (percentil 10), % en punta (6 a 10 p. m.), reactiva en exceso por kWh y picos de alta potencia (más de 0,6 kWh en una hora).
- **Segmentos:** reglas sobre la forma del perfil. El notebook mostró que k-means no da grupos estables con 22 hogares.
- **ICE** = 0,30 punta + 0,25 permanente + 0,20 similares + 0,15 regularidad + 0,10 reactiva. Cada subíndice es el rango del hogar entre los 22 (de 20 a 95), con la misma ventana de días para todos. Las caídas bruscas (por ejemplo, H11 desde el 22 de agosto) se excluyen.
- **Mora:** la probabilidad viene del modelo supervisado del notebook (`outputs/tabla_ice.csv`, `prob_mora_final`) si existe. Si no, se estima con el historial de pagos.
- **Portafolio:** solo los 6 productos de `portafolio.csv`, máximo 3 por hogar y cada uno con su señal.

El front solo calcula los **simuladores** (`domain/simuladorCliente.ts` y `domain/simuladorNino.ts`), que dependen de lo que mueve la persona.

**Alternativas.**

- Usar el JSON del notebook tal cual: no cuadra con las 5 partes del diseño.
- Calcular todo en el navegador: lento con 250.000 lecturas y mezcla responsabilidades.

**Consecuencias.** Las cifras difieren de los ejemplos del PDF (H11 tiene ICE 46, no 43): son las reales. Para usar el modelo real del equipo, basta con generar JSON con el mismo contrato. Los supuestos están en la decisión 012.
