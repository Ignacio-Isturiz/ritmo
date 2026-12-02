# Fichas por cliente — Ritmo

Cada ficha resume ICE, consumo, pistas NILM, mora, productos y plan El Niño.
Los valores de impacto usan supuestos declarados con escenarios (pipeline/supuestos.py).

## H08 — ICE 76.2 (bueno) · puesto 1 de 22

- **Segmento:** consumo bajo · sin rasgo dominante
- **Ritmo diario (NMF):** mixto: 56.9% ritmo de día y 43.1% de noche
- **ICE con otros pesos razonables:** entre 72.4 y 80.1
- **Subíndices (0-100, más es mejor):** permanente 65 · pago 73 · punta 95 · intensidad 81 · reactiva 71

**Consumo (ventana común)**

- 3.66 kWh/día; consumo permanente 0.073 kW (mínimo diario 0.06 kW) = 48% del día
- En punta: 12% del consumo (0.43 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 48% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 12% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.13 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 37% del consumo diario (tercio superior desde 0.38); en el tercio superior 17% de los meses
- eventos_alta_potencia: **media** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 6 h en 20% de los días (226 días con algún evento)

**Mora**

- Facturas etiquetadas: 12 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 21% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 26.6%

**Productos recomendados (máx. 3)**

- Ninguno: no hay evidencia suficiente para recomendar un producto.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.0 kWh/mes (nevera y espera 5.0 + resto 3.0) ≈ $7,096/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $12,694/mes sin plan vs $5,598/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H12 — ICE 74.1 (bueno) · puesto 2 de 22

- **Segmento:** consumo medio · diurno alto
- **Ritmo diario (NMF):** diurno: 65.6% ritmo de día y 34.4% de noche
- **ICE con otros pesos razonables:** entre 66.0 y 82.1
- **Subíndices (0-100, más es mejor):** permanente 100 · pago 78 · punta 48 · intensidad 43 · reactiva 86

**Consumo (ventana común)**

- 5.07 kWh/día; consumo permanente 0.061 kW (mínimo diario 0.05 kW) = 29% del día
- En punta: 16% del consumo (0.79 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 29% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 16% del consumo diario (tercio superior desde 0.16); en el tercio superior 17% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.08 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 43% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **baja** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 11 h en 14% de los días (209 días con algún evento)
- caida_consumo: **sin interpretación** — 5 días con consumo < 25% de su mediana; causa desconocida

**Mora**

- Facturas etiquetadas: 14 · con mora: 0
- Probabilidad fuera de muestra (val/test): media 16% en 7 facturas (moras reales: 0)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 21.8%

**Productos recomendados (máx. 3)**

1. **Solar** (confianza media) — Consumo diurno (9-17 h): 43% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses y 5.1 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 9.8 kWh/mes (nevera y espera 4.3 + resto 5.4) ≈ $8,597/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $17,469/mes sin plan vs $8,872/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H03 — ICE 68.1 (bueno) · puesto 3 de 22

- **Segmento:** consumo bajo · punta alta
- **Ritmo diario (NMF):** diurno: 71.6% ritmo de día y 28.4% de noche
- **ICE con otros pesos razonables:** entre 58.5 y 76.3
- **Subíndices (0-100, más es mejor):** permanente 90 · pago 74 · punta 19 · intensidad 71 · reactiva 81

**Consumo (ventana común)**

- 3.85 kWh/día; consumo permanente 0.070 kW (mínimo diario 0.04 kW) = 44% del día
- En punta: 19% del consumo (0.72 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 44% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **alta** — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.11 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 47% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **media** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 15 h en 18% de los días (166 días con algún evento)

**Mora**

- Facturas etiquetadas: 9 · con mora: 3
- Probabilidad fuera de muestra (val/test): media 22% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 26.2%

**Productos recomendados (máx. 3)**

1. **Solar comunitaria (VPP)** (confianza alta) — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.2 kWh/mes (nevera y espera 4.8 + resto 3.4) ≈ $7,253/mes
- Mover fuera de punta: 2.2 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $13,389/mes sin plan vs $6,135/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H07 — ICE 68.0 (bueno) · puesto 4 de 22

- **Segmento:** consumo bajo · punta alta
- **Ritmo diario (NMF):** mixto: 53.6% ritmo de día y 46.4% de noche
- **ICE con otros pesos razonables:** entre 57.7 y 76.9
- **Subíndices (0-100, más es mejor):** permanente 85 · pago 82 · punta 14 · intensidad 86 · reactiva 62

**Consumo (ventana común)**

- 3.63 kWh/día; consumo permanente 0.066 kW (mínimo diario 0.05 kW) = 44% del día
- En punta: 19% del consumo (0.69 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 44% del consumo diario (tercio superior desde 0.59); en el tercio superior 8% de los meses
- uso_en_punta: **alta** — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.20 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 35% del consumo diario (tercio superior desde 0.38); en el tercio superior 8% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 20 h en 3% de los días (35 días con algún evento)

**Mora**

- Facturas etiquetadas: 13 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 14% en 6 facturas (moras reales: 0)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 17.7%

**Productos recomendados (máx. 3)**

1. **Solar comunitaria (VPP)** (confianza alta) — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 7.7 kWh/mes (nevera y espera 4.6 + resto 3.1) ≈ $6,855/mes
- Mover fuera de punta: 2.1 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $12,568/mes sin plan vs $5,714/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): no

## H13 — ICE 67.2 (bueno) · puesto 5 de 22

- **Segmento:** consumo medio · punta alta
- **Ritmo diario (NMF):** nocturno: 44.6% ritmo de día y 55.4% de noche; cambió de 55.6% a 33.7% de día entre las dos mitades del periodo
- **ICE con otros pesos razonables:** entre 56.2 y 77.9
- **Subíndices (0-100, más es mejor):** permanente 95 · pago 85 · punta 24 · intensidad 33 · reactiva 76

**Consumo (ventana común)**

- 6.02 kWh/día; consumo permanente 0.075 kW (mínimo diario 0.05 kW) = 30% del día
- En punta: 19% del consumo (1.12 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 30% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **alta** — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 83% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.11 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 28% del consumo diario (tercio superior desde 0.38); en el tercio superior 8% de los meses
- eventos_alta_potencia: **alta** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 6 h en 39% de los días (321 días con algún evento)

**Mora**

- Facturas etiquetadas: 14 · con mora: 3
- Probabilidad fuera de muestra (val/test): media 13% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 14.7%

**Productos recomendados (máx. 3)**

1. **Solar comunitaria (VPP)** (confianza alta) — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 83% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 11.6 kWh/mes (nevera y espera 5.1 + resto 6.5) ≈ $10,252/mes
- Mover fuera de punta: 3.4 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $20,876/mes sin plan vs $10,624/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H14 — ICE 65.4 (bueno) · puesto 6 de 22

- **Segmento:** consumo alto · sin rasgo dominante
- **Ritmo diario (NMF):** mixto: 52.7% ritmo de día y 47.3% de noche
- **ICE con otros pesos razonables:** entre 57.7 y 72.2
- **Subíndices (0-100, más es mejor):** permanente 60 · pago 87 · punta 62 · intensidad 29 · reactiva 90

**Consumo (ventana común)**

- 6.21 kWh/día; consumo permanente 0.125 kW (mínimo diario 0.11 kW) = 48% del día
- En punta: 15% del consumo (0.94 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 48% del consumo diario (tercio superior desde 0.59); en el tercio superior 17% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 15% del consumo diario (tercio superior desde 0.16); en el tercio superior 8% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.07 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 35% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 12 h en 2% de los días (20 días con algún evento)

**Mora**

- Facturas etiquetadas: 15 · con mora: 1
- Probabilidad fuera de muestra (val/test): media 12% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 13.1%

**Productos recomendados (máx. 3)**

- Ninguno: no hay evidencia suficiente para recomendar un producto.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 13.7 kWh/mes (nevera y espera 8.9 + resto 4.9) ≈ $12,103/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $21,391/mes sin plan vs $9,288/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H04 — ICE 61.1 (bueno) · puesto 7 de 22

- **Segmento:** consumo medio · reactiva alta
- **Ritmo diario (NMF):** mixto: 57.4% ritmo de día y 42.6% de noche
- **ICE con otros pesos razonables:** entre 51.8 y 68.6
- **Subíndices (0-100, más es mejor):** permanente 75 · pago 81 · punta 43 · intensidad 62 · reactiva 5

**Consumo (ventana común)**

- 4.05 kWh/día; consumo permanente 0.077 kW (mínimo diario 0.06 kW) = 45% del día
- En punta: 16% del consumo (0.64 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 45% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 16% del consumo diario (tercio superior desde 0.16); en el tercio superior 17% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.60 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 38% del consumo diario (tercio superior desde 0.38); en el tercio superior 50% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 13 h en 0% de los días (2 días con algún evento)

**Mora**

- Facturas etiquetadas: 10 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 18% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 18.8%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.60 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.8 kWh/mes (nevera y espera 5.4 + resto 3.4) ≈ $7,782/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $14,091/mes sin plan vs $6,309/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H17 — ICE 61.0 (bueno) · puesto 8 de 22

- **Segmento:** consumo medio · sin rasgo dominante
- **Ritmo diario (NMF):** mixto: 50.0% ritmo de día y 50.0% de noche
- **ICE con otros pesos razonables:** entre 54.3 y 68.1
- **Subíndices (0-100, más es mejor):** permanente 55 · pago 82 · punta 33 · intensidad 52 · reactiva 95

**Consumo (ventana común)**

- 4.50 kWh/día; consumo permanente 0.092 kW (mínimo diario 0.07 kW) = 49% del día
- En punta: 16% del consumo (0.73 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 49% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **baja** — Consumo en horas punta: 16% del consumo diario (tercio superior desde 0.16); en el tercio superior 33% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.04 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 34% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 13 h en 2% de los días (40 días con algún evento)

**Mora**

- Facturas etiquetadas: 14 · con mora: 1
- Probabilidad fuera de muestra (val/test): media 16% en 7 facturas (moras reales: 0)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 18.4%

**Productos recomendados (máx. 3)**

- Ninguno: no hay evidencia suficiente para recomendar un producto.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 9.9 kWh/mes (nevera y espera 6.4 + resto 3.6) ≈ $8,845/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $15,657/mes sin plan vs $6,812/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H21 — ICE 57.4 (medio) · puesto 9 de 22

- **Segmento:** consumo alto · diurno alto
- **Ritmo diario (NMF):** diurno: 70.8% ritmo de día y 29.2% de noche
- **ICE con otros pesos razonables:** entre 47.9 y 66.0
- **Subíndices (0-100, más es mejor):** permanente 80 · pago 68 · punta 52 · intensidad 5 · reactiva 52

**Consumo (ventana común)**

- 7.38 kWh/día; consumo permanente 0.136 kW (mínimo diario 0.12 kW) = 44% del día
- En punta: 16% del consumo (1.15 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 44% del consumo diario (tercio superior desde 0.59); en el tercio superior 0% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 16% del consumo diario (tercio superior desde 0.16); en el tercio superior 8% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.24 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 45% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **media** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 11 h en 17% de los días (179 días con algún evento)

**Mora**

- Facturas etiquetadas: 14 · con mora: 3
- Probabilidad fuera de muestra (val/test): media 12% en 7 facturas (moras reales: 3)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 32.3%

**Productos recomendados (máx. 3)**

1. **Solar** (confianza media) — Consumo diurno (9-17 h): 45% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses y 7.4 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).
2. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 32% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 15.9 kWh/mes (nevera y espera 9.6 + resto 6.3) ≈ $14,057/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $25,577/mes sin plan vs $11,519/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): no

## H20 — ICE 55.8 (medio) · puesto 10 de 22

- **Segmento:** consumo alto · diurno alto
- **Ritmo diario (NMF):** diurno: 61.0% ritmo de día y 39.0% de noche
- **ICE con otros pesos razonables:** entre 44.9 y 65.8
- **Subíndices (0-100, más es mejor):** permanente 40 · pago 87 · punta 86 · intensidad 14 · reactiva 29

**Consumo (ventana común)**

- 6.80 kWh/día; consumo permanente 0.159 kW (mínimo diario 0.11 kW) = 56% del día
- En punta: 14% del consumo (0.93 kWh/día)
- Conexión: una fase; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 56% del consumo diario (tercio superior desde 0.59); en el tercio superior 67% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 14% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.53 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 39% del consumo diario (tercio superior desde 0.38); en el tercio superior 75% de los meses
- eventos_alta_potencia: **media** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 13 h en 18% de los días (307 días con algún evento)

**Mora**

- Facturas etiquetadas: 15 · con mora: 1
- Probabilidad fuera de muestra (val/test): media 14% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 13.2%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.53 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).
2. **Solar** (confianza media) — Consumo diurno (9-17 h): 39% del consumo diario (tercio superior desde 0.38); en el tercio superior 75% de los meses y 6.8 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 15.6 kWh/mes (nevera y espera 10.8 + resto 4.8) ≈ $13,765/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $23,450/mes sin plan vs $9,685/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): SÍ; alto (+30%): SÍ

## H01 — ICE 54.3 (medio) · puesto 11 de 22

- **Segmento:** consumo bajo · permanente alto
- **Ritmo diario (NMF):** mixto: 52.2% ritmo de día y 47.8% de noche
- **ICE con otros pesos razonables:** entre 40.0 y 66.3
- **Subíndices (0-100, más es mejor):** permanente 0 · pago 66 · punta 81 · intensidad 100 · reactiva 67

**Consumo (ventana común)**

- 2.27 kWh/día; consumo permanente 0.074 kW (mínimo diario 0.06 kW) = 78% del día
- En punta: 14% del consumo (0.32 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **alta** — Consumo permanente: 78% del consumo diario (tercio superior desde 0.59); en el tercio superior 100% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 14% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.18 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 33% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 8 h en 1% de los días (7 días con algún evento)

**Mora**

- Facturas etiquetadas: 9 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 24% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 34.1%

**Productos recomendados (máx. 3)**

1. **Eficiencia energética (diagnóstico energético profundo)** (confianza alta) — Consumo permanente: 78% del consumo diario (tercio superior desde 0.59); en el tercio superior 100% de los meses. Diagnóstico para ubicar qué queda encendido.
2. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 34% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 5.9 kWh/mes (nevera y espera 5.1 + resto 0.9) ≈ $5,224/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $7,824/mes sin plan vs $2,601/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): SÍ; alto (+30%): SÍ

## H09 — ICE 53.9 (medio) · puesto 12 de 22

- **Segmento:** consumo alto · diurno alto
- **Ritmo diario (NMF):** diurno: 66.8% ritmo de día y 33.2% de noche
- **ICE con otros pesos razonables:** entre 43.0 y 63.6
- **Subíndices (0-100, más es mejor):** permanente 45 · pago 76 · punta 90 · intensidad 10 · reactiva 19

**Consumo (ventana común)**

- 7.01 kWh/día; consumo permanente 0.162 kW (mínimo diario 0.15 kW) = 56% del día
- En punta: 13% del consumo (0.89 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 56% del consumo diario (tercio superior desde 0.59); en el tercio superior 33% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 13% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.55 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 45% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **media** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 10 h en 17% de los días (234 días con algún evento)

**Mora**

- Facturas etiquetadas: 14 · con mora: 3
- Probabilidad fuera de muestra (val/test): media 13% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 24.1%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.55 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).
2. **Solar** (confianza media) — Consumo diurno (9-17 h): 45% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses y 7.0 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 16.3 kWh/mes (nevera y espera 11.6 + resto 4.7) ≈ $14,440/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $24,307/mes sin plan vs $9,868/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H05 — ICE 50.7 (medio) · puesto 13 de 22

- **Segmento:** consumo bajo · permanente alto
- **Ritmo diario (NMF):** mixto: 53.2% ritmo de día y 46.8% de noche
- **ICE con otros pesos razonables:** entre 38.2 y 61.8
- **Subíndices (0-100, más es mejor):** permanente 10 · pago 88 · punta 67 · intensidad 76 · reactiva 10

**Consumo (ventana común)**

- 3.78 kWh/día; consumo permanente 0.106 kW (mínimo diario 0.10 kW) = 68% del día
- En punta: 15% del consumo (0.56 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **alta** — Consumo permanente: 68% del consumo diario (tercio superior desde 0.59); en el tercio superior 100% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 15% del consumo diario (tercio superior desde 0.16); en el tercio superior 8% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.59 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 35% del consumo diario (tercio superior desde 0.38); en el tercio superior 8% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 9 h en 1% de los días (10 días con algún evento)

**Mora**

- Facturas etiquetadas: 15 · con mora: 0
- Probabilidad fuera de muestra (val/test): media 13% en 7 facturas (moras reales: 0)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 12.2%

**Productos recomendados (máx. 3)**

1. **Eficiencia energética (diagnóstico energético profundo)** (confianza alta) — Consumo permanente: 68% del consumo diario (tercio superior desde 0.59); en el tercio superior 100% de los meses. Diagnóstico para ubicar qué queda encendido.
2. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.59 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 9.4 kWh/mes (nevera y espera 7.5 + resto 1.9) ≈ $8,255/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $12,943/mes sin plan vs $4,688/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): SÍ

## H18 — ICE 50.6 (medio) · puesto 14 de 22

- **Segmento:** consumo alto · diurno alto
- **Ritmo diario (NMF):** diurno: 61.0% ritmo de día y 39.0% de noche
- **ICE con otros pesos razonables:** entre 42.0 y 59.1
- **Subíndices (0-100, más es mejor):** permanente 35 · pago 87 · punta 57 · intensidad 24 · reactiva 33

**Consumo (ventana común)**

- 6.22 kWh/día; consumo permanente 0.151 kW (mínimo diario 0.10 kW) = 58% del día
- En punta: 15% del consumo (0.95 kWh/día)
- Conexión: una fase; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 58% del consumo diario (tercio superior desde 0.59); en el tercio superior 83% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 15% del consumo diario (tercio superior desde 0.16); en el tercio superior 8% de los meses
- componente_reactiva: **media** — Componente reactiva (inductiva): 0.45 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 67% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 40% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **baja** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 12 h en 7% de los días (99 días con algún evento)

**Mora**

- Facturas etiquetadas: 15 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 12% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 13.1%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza media) — Componente reactiva (inductiva): 0.45 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 67% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).
2. **Solar** (confianza media) — Consumo diurno (9-17 h): 40% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses y 6.2 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 14.5 kWh/mes (nevera y espera 10.4 + resto 4.1) ≈ $12,796/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $21,440/mes sin plan vs $8,645/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): SÍ; alto (+30%): SÍ

## H16 — ICE 49.3 (medio) · puesto 15 de 22

- **Segmento:** consumo bajo · sin rasgo dominante
- **Ritmo diario (NMF):** nocturno: 38.4% ritmo de día y 61.6% de noche
- **ICE con otros pesos razonables:** entre 42.6 y 56.3
- **Subíndices (0-100, más es mejor):** permanente 70 · pago 24 · punta 38 · intensidad 67 · reactiva 48

**Consumo (ventana común)**

- 3.90 kWh/día; consumo permanente 0.076 kW (mínimo diario 0.07 kW) = 47% del día
- En punta: 16% del consumo (0.62 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 47% del consumo diario (tercio superior desde 0.59); en el tercio superior 42% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 16% del consumo diario (tercio superior desde 0.16); en el tercio superior 42% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.25 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 27% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 13 h en 1% de los días (13 días con algún evento)

**Mora**

- Facturas etiquetadas: 11 · con mora: 7
- Probabilidad fuera de muestra (val/test): media 31% en 7 facturas (moras reales: 6)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 76.3%

**Productos recomendados (máx. 3)**

1. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 76% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.5 kWh/mes (nevera y espera 5.4 + resto 3.2) ≈ $7,592/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $13,579/mes sin plan vs $5,986/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): SÍ; medio (+15%): SÍ; alto (+30%): SÍ

## H02 — ICE 47.5 (medio) · puesto 16 de 22

- **Segmento:** consumo bajo · reactiva alta
- **Ritmo diario (NMF):** nocturno: 21.2% ritmo de día y 78.8% de noche
- **ICE con otros pesos razonables:** entre 33.6 y 61.6
- **Subíndices (0-100, más es mejor):** permanente 15 · pago 35 · punta 100 · intensidad 95 · reactiva 0

**Consumo (ventana común)**

- 3.43 kWh/día; consumo permanente 0.095 kW (mínimo diario 0.05 kW) = 67% del día
- En punta: 11% del consumo (0.38 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **baja** — Consumo permanente: 67% del consumo diario (tercio superior desde 0.59); en el tercio superior 42% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 11% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.68 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 22% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 2 h en 0% de los días (1 días con algún evento)

**Mora**

- Facturas etiquetadas: 9 · con mora: 7
- Probabilidad fuera de muestra (val/test): media 39% en 7 facturas (moras reales: 6)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 65.0%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.68 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).
2. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 65% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.1 kWh/mes (nevera y espera 5.9 + resto 2.2) ≈ $7,184/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $11,895/mes sin plan vs $4,712/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): SÍ; medio (+15%): SÍ; alto (+30%): SÍ

## H22 — ICE 46.9 (medio) · puesto 17 de 22

- **Segmento:** consumo alto · diurno alto
- **Ritmo diario (NMF):** diurno: 65.4% ritmo de día y 34.6% de noche
- **ICE con otros pesos razonables:** entre 39.0 y 53.9
- **Subíndices (0-100, más es mejor):** permanente 30 · pago 66 · punta 71 · intensidad 19 · reactiva 43

**Consumo (ventana común)**

- 6.60 kWh/día; consumo permanente 0.163 kW (mínimo diario 0.10 kW) = 59% del día
- En punta: 15% del consumo (0.97 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **media** — Consumo permanente: 59% del consumo diario (tercio superior desde 0.59); en el tercio superior 58% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 15% del consumo diario (tercio superior desde 0.16); en el tercio superior 8% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.38 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **alta** — Consumo diurno (9-17 h): 42% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses
- eventos_alta_potencia: **baja** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 14 h en 11% de los días (104 días con algún evento)

**Mora**

- Facturas etiquetadas: 10 · con mora: 7
- Probabilidad fuera de muestra (val/test): media 26% en 7 facturas (moras reales: 6)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 34.3%

**Productos recomendados (máx. 3)**

1. **Eficiencia energética (diagnóstico energético profundo)** (confianza media) — Consumo permanente: 59% del consumo diario (tercio superior desde 0.59); en el tercio superior 58% de los meses. Diagnóstico para ubicar qué queda encendido.
2. **Solar** (confianza media) — Consumo diurno (9-17 h): 42% del consumo diario (tercio superior desde 0.38); en el tercio superior 100% de los meses y 6.6 kWh/día (>= mediana 4.5). Confianza rebajada un nivel: falta saber si hay techo apto (requiere visita).
3. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 34% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 15.5 kWh/mes (nevera y espera 11.2 + resto 4.3) ≈ $13,772/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $22,964/mes sin plan vs $9,192/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): SÍ; alto (+30%): SÍ

## H10 — ICE 45.5 (medio) · puesto 18 de 22

- **Segmento:** consumo medio · punta alta
- **Ritmo diario (NMF):** mixto: 59.6% ritmo de día y 40.4% de noche
- **ICE con otros pesos razonables:** entre 36.4 y 54.6
- **Subíndices (0-100, más es mejor):** permanente 50 · pago 82 · punta 10 · intensidad 38 · reactiva 24

**Consumo (ventana común)**

- 5.20 kWh/día; consumo permanente 0.111 kW (mínimo diario 0.06 kW) = 51% del día
- En punta: 19% del consumo (1.00 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **sin evidencia** — Consumo permanente: 51% del consumo diario (tercio superior desde 0.59); en el tercio superior 58% de los meses
- uso_en_punta: **alta** — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.53 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 37% del consumo diario (tercio superior desde 0.38); en el tercio superior 25% de los meses
- eventos_alta_potencia: **baja** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 19 h en 11% de los días (112 días con algún evento)

**Mora**

- Facturas etiquetadas: 15 · con mora: 1
- Probabilidad fuera de muestra (val/test): media 17% en 7 facturas (moras reales: 1)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 18.2%

**Productos recomendados (máx. 3)**

1. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.53 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 100% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).
2. **Solar comunitaria (VPP)** (confianza alta) — Consumo en horas punta: 19% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 11.6 kWh/mes (nevera y espera 7.7 + resto 4.0) ≈ $10,310/mes
- Mover fuera de punta: 3.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $18,015/mes sin plan vs $7,705/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): no

## H06 — ICE 43.5 (medio) · puesto 19 de 22

- **Segmento:** consumo medio · sin rasgo dominante
- **Ritmo diario (NMF):** nocturno: 40.3% ritmo de día y 59.7% de noche
- **ICE con otros pesos razonables:** entre 37.2 y 50.1
- **Subíndices (0-100, más es mejor):** permanente 25 · pago 70 · punta 29 · intensidad 48 · reactiva 57

**Consumo (ventana común)**

- 4.54 kWh/día; consumo permanente 0.113 kW (mínimo diario 0.08 kW) = 60% del día
- En punta: 18% del consumo (0.80 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **baja** — Consumo permanente: 60% del consumo diario (tercio superior desde 0.59); en el tercio superior 33% de los meses
- uso_en_punta: **media** — Consumo en horas punta: 18% del consumo diario (tercio superior desde 0.16); en el tercio superior 67% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.20 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 28% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 20 h en 5% de los días (47 días con algún evento)

**Mora**

- Facturas etiquetadas: 9 · con mora: 3
- Probabilidad fuera de muestra (val/test): media 24% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 30.2%

**Productos recomendados (máx. 3)**

1. **Solar comunitaria (VPP)** (confianza media) — Consumo en horas punta: 18% del consumo diario (tercio superior desde 0.16); en el tercio superior 67% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.
2. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 30% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 10.6 kWh/mes (nevera y espera 7.6 + resto 3.0) ≈ $9,414/mes
- Mover fuera de punta: 2.4 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $15,738/mes sin plan vs $6,324/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): SÍ; alto (+30%): SÍ

## H19 — ICE 40.8 (medio) · puesto 20 de 22

- **Segmento:** consumo alto · permanente alto
- **Ritmo diario (NMF):** mixto: 50.8% ritmo de día y 49.2% de noche
- **ICE con otros pesos razonables:** entre 28.7 y 51.7
- **Subíndices (0-100, más es mejor):** permanente 20 · pago 73 · punta 76 · intensidad 0 · reactiva 14

**Consumo (ventana común)**

- 7.73 kWh/día; consumo permanente 0.208 kW (mínimo diario 0.18 kW) = 64% del día
- En punta: 15% del consumo (1.13 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **alta** — Consumo permanente: 64% del consumo diario (tercio superior desde 0.59); en el tercio superior 83% de los meses
- uso_en_punta: **sin evidencia** — Consumo en horas punta: 15% del consumo diario (tercio superior desde 0.16); en el tercio superior 0% de los meses
- componente_reactiva: **alta** — Componente reactiva (inductiva): 0.58 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 92% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 34% del consumo diario (tercio superior desde 0.38); en el tercio superior 0% de los meses
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 13 h en 4% de los días (66 días con algún evento)

**Mora**

- Facturas etiquetadas: 9 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 15% en 7 facturas (moras reales: 2)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 27.4%

**Productos recomendados (máx. 3)**

1. **Eficiencia energética (diagnóstico energético profundo)** (confianza alta) — Consumo permanente: 64% del consumo diario (tercio superior desde 0.59); en el tercio superior 83% de los meses. Diagnóstico para ubicar qué queda encendido.
2. **EPM a tu puerta** (confianza alta) — Componente reactiva (inductiva): 0.58 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 92% de los meses. Revisión técnica de equipos y redes internas (la reactiva alta suele venir de equipos con motor).

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 18.9 kWh/mes (nevera y espera 14.6 + resto 4.3) ≈ $16,738/mes
- Mover fuera de punta: 0.0 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $26,796/mes sin plan vs $10,058/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): SÍ; medio (+15%): SÍ; alto (+30%): SÍ

## H15 — ICE 33.7 (atención) · puesto 21 de 22

- **Segmento:** consumo bajo · autogenera
- **Ritmo diario (NMF):** no evaluable (la autogeneración oculta el consumo de día)
- **ICE con otros pesos razonables:** entre 15.6 y 54.5
- **Subíndices (0-100, más es mejor):** permanente s/d · pago 0 · punta 0 · intensidad 90 · reactiva 100

**Consumo (ventana común)**

- 3.53 kWh/día; consumo permanente 0.103 kW (mínimo diario 0.00 kW) = 70% del día
- En punta: 22% del consumo (0.79 kWh/día)
- Conexión: una fase; autogeneración: sí

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **no evaluable** — La autogeneración tapa el consumo real de día: no se puede medir
- uso_en_punta: **alta** — Consumo en horas punta: 22% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.00 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 0% de los meses
- consumo_diurno: **no evaluable** — La autogeneración tapa el consumo real de día: no se puede medir
- eventos_alta_potencia: **sin evidencia** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 20 h en 2% de los días (26 días con algún evento)
- autogeneracion: **alta** — Inyecta 1.69 kWh/día a la red, solo de día

**Mora**

- Facturas etiquetadas: 12 · con mora: 11
- Probabilidad fuera de muestra (val/test): media 46% en 5 facturas (moras reales: 5)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 99.8%

**Productos recomendados (máx. 3)**

1. **Solar + Baterías** (confianza alta) — Inyecta 1.69 kWh/día a la red, solo de día; y Consumo en horas punta: 22% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses. Ya tiene paneles: guardar lo que inyecta de día para la noche.
2. **Energía prepago** (confianza media) — Probabilidad de mora del scoring final 100% (umbral del modelo 15%). Pagar por adelantado ayuda a controlar el gasto; ofrecer, no imponer.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 8.1 kWh/mes (nevera y espera 5.6 + resto 2.5) ≈ $7,204/mes
- Mover fuera de punta: 2.4 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $12,322/mes sin plan vs $5,118/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): SÍ; medio (+15%): SÍ; alto (+30%): SÍ

## H11 — ICE 32.8 (atención) · puesto 22 de 22

- **Segmento:** consumo medio · punta alta
- **Ritmo diario (NMF):** mixto: 58.8% ritmo de día y 41.2% de noche
- **ICE con otros pesos razonables:** entre 22.6 y 42.8
- **Subíndices (0-100, más es mejor):** permanente 5 · pago 72 · punta 5 · intensidad 57 · reactiva 38

**Consumo (ventana común)**

- 4.48 kWh/día; consumo permanente 0.141 kW (mínimo diario 0.10 kW) = 76% del día
- En punta: 20% del consumo (0.89 kWh/día)
- Conexión: dos fases; autogeneración: no

**Pistas de uso (NILM, con confianza)**

- carga_permanente: **baja** — Consumo permanente: 76% del consumo diario (tercio superior desde 0.59); en el tercio superior 42% de los meses
- uso_en_punta: **alta** — Consumo en horas punta: 20% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses
- componente_reactiva: **sin evidencia** — Componente reactiva (inductiva): 0.44 kVArh por kWh (tercio superior desde 0.45); en el tercio superior 42% de los meses
- consumo_diurno: **sin evidencia** — Consumo diurno (9-17 h): 37% del consumo diario (tercio superior desde 0.38); en el tercio superior 8% de los meses
- eventos_alta_potencia: **baja** — Horas de consumo >= 3x su mediana y >= 0,6 kWh se repiten a las 10 h en 8% de los días (60 días con algún evento)
- caida_consumo: **sin interpretación** — 37 días con consumo < 25% de su mediana; causa desconocida

**Mora**

- Facturas etiquetadas: 15 · con mora: 2
- Probabilidad fuera de muestra (val/test): media 18% en 7 facturas (moras reales: 0)
- Probabilidad del scoring final (modelo con todo lo conocido, no evaluado aparte): 28.1%

**Productos recomendados (máx. 3)**

1. **Solar comunitaria (VPP)** (confianza alta) — Consumo en horas punta: 20% del consumo diario (tercio superior desde 0.16); en el tercio superior 100% de los meses. Encaja con respuesta de la demanda (mover consumo de punta) sin instalar nada.

**Plan El Niño (si el hogar lo cumple; con supuestos declarados)**

- Ahorrar: 11.0 kWh/mes (nevera y espera 8.6 + resto 2.4) ≈ $9,724/mes
- Mover fuera de punta: 2.7 kWh/mes (no baja la factura con tarifa plana)
- Alza de la factura: $15,444/mes sin plan vs $5,720/mes con plan
- Riesgo por alza (factura supera la mayor que pagó a tiempo): bajo (+5%): no; medio (+15%): no; alto (+30%): no
