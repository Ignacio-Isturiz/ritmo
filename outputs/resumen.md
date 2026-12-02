# Resumen — Ritmo (22 hogares)

## Resultados
- **Datos:** 22 hogares, consumo horario completo; ventana común 2025-10-24 a 2026-09-27. Lo facturado coincide con lo medido (mediana 1.05).
- **Perfiles:** Ningún k es estable con grupos de al menos 2 hogares (k=[6] es estable pero deja algún grupo de 1 hogar): no hay grupos claros. Segmento = regla descriptiva (nivel de consumo + rasgo NILM con confianza alta).
- **Ritmos (NMF):** 2 ritmos diarios estables (de día y de noche; explican 27% de la variación entre días); hogares mixto 10, diurno 7, nocturno 4, no evaluable 1; cambiaron de ritmo: H13.
- **Consumo permanente (GMM):** mediana 0.105 kW por hogar (54% del consumo diario); acuerdo con la regla simple ρ = 0.87.
- **NILM:** 113 pistas de patrón; 25 con confianza alta. No se identifican aparatos específicos (resolución horaria). El reparto por categorías de uso es una ESTIMACIÓN: los datos no traen consumo por aparato y no se puede medir su acierto.
- **Mora (test, 86 facturas, 26 moras):** modelo PR-AUC 0.58, precisión 0.38, recall 0.81, Brier 0.189; regla 'tasa_mora_conocida>=0.5' PR-AUC 0.51, precisión 0.83, recall 0.38. Sin H15: modelo 0.53 vs regla 0.46.
  - todos: el modelo tiene más PR-AUC (0.58 vs 0.51) pero la diferencia no es concluyente (IC 90 % incluye 0: [-0.00, 0.19]).
  - sin_H15: el modelo tiene más PR-AUC (0.53 vs 0.46) pero la diferencia no es concluyente (IC 90 % incluye 0: [-0.01, 0.21]).
- **ICE:** de 32.8 a 76.2; bandas: medio 12, bueno 8, atención 2. Spearman con pesos aleatorios (peor 5 %) 0.73.
- **Receta:** 32 recomendaciones; 3 hogares sin producto; EPM_A_TU_PUERTA 8, PREPAGO 7, SOLAR_COMUNITARIA 6, SOLAR 6, EFICIENCIA 4, SOLAR_BATERIAS 1.
- **Impacto (escenario medio, punta 18-21 h, 22 hogares):** ahorro 1.23 MWh/año (0.00123 GWh); movido 53 kWh/año; 0.207 kW (0.00021 MW) evitados en punta (demanda simultánea).
- **Riesgo por alza (+15 %):** 9 hogares en riesgo, 7 agravados.
- **Plan El Niño por usos (NILM estimado, si todos cumplen):** recortando 10% de nevera y espera y 5% del resto, los 22 hogares ahorran 248 kWh/mes (7.5%; 3.02 MWh/año = 0.0030 GWh) y evitan 0.41 kW (0.00041 MW) en punta; con un alza de 15% los hogares en riesgo pasan de 9 a 4.

## Límites
- 22 hogares y ~1 año: todo es descriptivo de este grupo; no se extrapola.
- Test con 26 moras: las métricas tienen mucha incertidumbre (ver IC bootstrap).
- La mora está concentrada en pocos hogares; el modelo aprende sobre todo "quién ya debía".
- Las probabilidades fuera de muestra subestiman la mora observada (test: media 0.21 vs real 0.30): leerlas como orden, no como porcentaje exacto.
- Resolución horaria: NILM solo da patrones; el consumo permanente es una estimación (GMM vs mínimo).
- H15 tiene autogeneración: su consumo real no se ve; varias métricas quedan no evaluables.
- Subíndices de energía del ICE son relativos a estos 22 hogares.
- No hay tamaño del hogar, tipo de vivienda ni techo: limita intensidad, SOLAR y comparaciones.

## Decisiones propias y supuestos
- "Cancelada" queda fuera de la etiqueta (27 facturas; con ellas la tasa pasaría de 23,8 % a 29,3 %).
- Supuestos de pipeline/supuestos.py con escenarios bajo/medio/alto: horas punta, alza, adopción, reducción de carga permanente, desplazamiento, ahorro de conducta, horas destino.
- Pesos del ICE y bandas (40/60), con su prueba de sensibilidad.
- Umbral del modelo (0.148, máximo F1 en validación): favorece recall; marca a muchos hogares.

