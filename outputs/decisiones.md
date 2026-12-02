# Decisiones del proyecto Ritmo

Generado por el notebook (`pipeline/decisiones.py`). Las cifras salen del código.

## 2. ETL (aprobadas)

### D1. Canceladas fuera de la etiqueta de mora

- **Motivo:** Su significado (anulación, refacturación o castigo) no viene en los datos
- **Alternativa:** Etiquetarlas con la regla de 30 días
- **Cifras:** 27 canceladas; si entraran: 300 facturas, 88 mora (29,3 % vs 23,8 %)
- **Cómo verificar:** out['sensibilidad_etiqueta'] y tests/test_etl.py::test_real_canceladas_fuera_de_etiqueta

### D2. Pagar el día 30 es a tiempo; mora = después del día 30 o sin pagar

- **Motivo:** Decisión de negocio aprobada
- **Alternativa:** Contar el día 30 como mora (daría 67/206)
- **Cifras:** Etiqueta oficial 273 facturas: 65 mora / 208 sin mora
- **Cómo verificar:** tests/test_etl.py::test_real_pago_dia_30_es_a_tiempo

### D3. Falla de lectura: vaciar tensiones y corrientes afectadas, conservar energías

- **Motivo:** Si hubo energía hubo tensión: el 0 es del medidor
- **Alternativa:** Dejar los ceros (sesgan cualquier variable de tensión/corriente)
- **Cifras:** 1.307 horas en H03, H15, H18, H19
- **Cómo verificar:** tests/test_etl.py::test_real_falla_lectura

## 3. Exploración

### D4. Comparar hogares solo en la ventana común

- **Motivo:** Los hogares que empezaron antes tendrían más meses (y otras temporadas) y no serían comparables
- **Alternativa:** Usar toda la historia de cada hogar
- **Cifras:** 2025-10-24 a 2026-09-27, 339 días
- **Cómo verificar:** features.ventana_comun; tests/test_features.py::test_ventana_comun_y_variables_hogar

### D5. Horas punta como supuesto con dos escenarios (18-21 h central; 19-22 h alterno)

- **Motivo:** Los datos no traen una definición de horas punta; la demanda conjunta observada es máxima entre 19 y 22 h
- **Alternativa:** Fijar una sola franja
- **Cifras:** Máximo medio de la demanda conjunta a las 20 h (6.48 kW)
- **Cómo verificar:** pipeline/supuestos.py y explore.demanda_conjunta

### D6. `cons` se interpreta como kWh por hora (energía tomada de la red)

- **Motivo:** Lo facturado y lo medido coinciden en la mayoría de facturas
- **Alternativa:** Tratarlo como potencia instantánea
- **Cifras:** Mediana facturado/medido 1.05; 88% de 323 facturas entre 0,8 y 1,25
- **Cómo verificar:** explore.facturado_vs_medido

### D7. Reportar mora con y sin H15

- **Motivo:** H15 concentra la mora y podría inflar las métricas
- **Alternativa:** Reportar solo el total
- **Cifras:** H15: 11 de 65 moras etiquetadas
- **Cómo verificar:** Subconjuntos 'todos' y 'sin_H15' en models/mora_config.json

## 4. Variables

### D8. Consumo permanente = GMM (ML); para impacto se usa el mínimo diario (límite inferior)

- **Motivo:** La GMM ordena igual que la regla simple pero da valores algo mayores; para no exagerar ahorros se usa el menor
- **Alternativa:** Usar solo la regla simple, o la GMM también en impacto
- **Cifras:** Spearman GMM vs mínimo diario = 0.87; mediana GMM 0.105 kW vs mínimo 0.070 kW
- **Cómo verificar:** tests/test_features.py::test_permanente_gmm_coincide_con_regla_simple

### D9. Variables de factura construidas solo con lo conocido el día de emisión

- **Motivo:** Evitar fugas: nada posterior a la emisión entra al modelo; `state` excluido
- **Alternativa:** Usar el historial completo (fuga)
- **Cifras:** 345 facturas, 8 variables candidatas
- **Cómo verificar:** tests/test_features.py::test_variables_factura_sin_fuga (recalcula 30 facturas a mano)

## 5. NILM

### D10. Pistas de patrón con confianza (alta/media/baja/sin evidencia), sin nombrar aparatos

- **Motivo:** Con datos horarios no hay resolución para separar aparatos; la confianza combina intensidad y repetición mensual
- **Alternativa:** Desagregar por aparato (no sostenible con esta resolución)
- **Cifras:** 113 pistas; 25 altas, 67 sin evidencia
- **Cómo verificar:** nilm.pistas; tests/test_nilm_split.py::test_pistas_solo_niveles_validos_y_sin_aparatos

### D11. Categorías de uso estimadas (5), siempre rotuladas como estimación

- **Motivo:** El enunciado permite categorías de uso; los datos no traen consumo por aparato, así que no se mide el acierto
- **Alternativa:** Atribuir kWh a aparatos específicos (televisor, licuadora): no sostenible con datos horarios
- **Cifras:** base 50%, sin identificar 23%
- **Cómo verificar:** DES.desagregar; tests/test_desagregacion.py; outputs/desagregacion.csv

## 6. Split

### D12. Split temporal por emisión con hueco: train < 2026-01-01, val ene-mar 2026, test desde 2026-04-01

- **Motivo:** Entrenar solo con etiquetas conocidas antes del bloque siguiente
- **Alternativa:** Split aleatorio (mezcla futuro y pasado) o sin hueco (fuga de etiquetas)
- **Cifras:** train: 100 filas, 22 hogares, 20 moras; hueco_train_val: 22 filas, 22 hogares, 1 moras; val: 65 filas, 22 hogares, 18 moras; test: 86 filas, 22 hogares, 26 moras
- **Cómo verificar:** tests/test_nilm_split.py::test_split_real_sin_fuga

## 7. Modelos

### D13. Perfiles: no hay grupos claros; segmento por regla descriptiva

- **Motivo:** Ningún k es estable con grupos de al menos 2 hogares (k=[6] es estable pero deja algún grupo de 1 hogar): no hay grupos claros
- **Alternativa:** Forzar el k con mejor silueta aunque sea inestable
- **Cifras:** k=2: silueta 0.28, estabilidad 0.41; k=3: silueta 0.26, estabilidad 0.35; k=4: silueta 0.28, estabilidad 0.52; k=5: silueta 0.28, estabilidad 0.60; k=6: silueta 0.28, estabilidad 0.63
- **Cómo verificar:** SEG.evaluar_k / SEG.elegir_k; cambiar n_init en segmentation._km para ver la fragilidad

### D14. Perfil de ritmo: mezcla de 2 ritmos diarios (NMF) por hogar

- **Motivo:** Los hogares no forman grupos; los ritmos son estables al remuestrear hogares y se repiten en el tiempo
- **Alternativa:** K-means de hogares, días, semanas o meses; tipos de día por hogar; 3 a 6 ritmos
- **Cifras:** similitud 0.965 (p10 0.928), explica 27%, correlación entre mitades 0.90
- **Cómo verificar:** SEG.evaluar_ritmos / SEG.ajustar_ritmos; outputs/ritmos.png; tabla_ice.csv (ritmo_dia, perfil_ritmo)

### D15. Mora: logística con 'historial_pago+factura', C=0.1, peso=ninguno, umbral=0.148; regla de comparación 'tasa_mora_conocida>=0.5'

- **Motivo:** Mayor PR-AUC en validación (empates: menos variables); umbral = máximo F1 en validación
- **Alternativa:** Otros 11 candidatos y 2 reglas (tabla de candidatos)
- **Cifras:** Val: PR-AUC 0.549 (prevalencia 0.277), precisión 0.42, recall 0.78, 18 moras
- **Cómo verificar:** models/mora_config.json (huella 405ecc75dd58c326) escrito antes de evaluar test

### D16. Resultado en test (evaluado una vez)

- **Motivo:** Medir el modelo congelado frente a la regla, con y sin H15
- **Alternativa:** —
- **Cifras:** Todos: modelo PR-AUC 0.578, Brier 0.189, precisión 0.38, recall 0.81 | regla PR-AUC 0.507, precisión 0.83, recall 0.38 | Sin H15: modelo 0.530 vs regla 0.457
- **Cómo verificar:** models/mora_test_resultado.json; todos: el modelo tiene más PR-AUC (0.58 vs 0.51) pero la diferencia no es concluyente (IC 90 % incluye 0: [-0.00, 0.19]). sin_H15: el modelo tiene más PR-AUC (0.53 vs 0.46) pero la diferencia no es concluyente (IC 90 % incluye 0: [-0.01, 0.21]).

## 8. Scoring

### D17. Separar probabilidades fuera de muestra (evaluadas) de las del scoring final (no evaluadas)

- **Motivo:** El modelo final usa todas las etiquetas; no queda nada para evaluarlo aparte
- **Alternativa:** Mostrar una sola probabilidad (ocultaría cuál fue evaluada)
- **Cifras:** test (modelo con lo conocido antes de test): prob media 0.21 vs mora real 0.30 (86 facturas); val (modelo entrenado con train): prob media 0.17 vs mora real 0.28 (65 facturas)
- **Cómo verificar:** Columnas prob_mora_final y prob_fuera_muestra_media en outputs/tabla_ice.csv

### D18. ICE con pesos permanente 0,30 · pago 0,25 · punta 0,20 · intensidad 0,15 · reactiva 0,10

- **Motivo:** Prioriza energía evitable y capacidad de pago; ver justificación por subíndice
- **Alternativa:** Pesos iguales (también probado)
- **Cifras:** Spearman con pesos iguales 0.95; aleatorios mediana 0.93, peor 5 % 0.73; hogares que cambian de banda (mediana) 4
- **Cómo verificar:** scoring.sensibilidad; columnas ice_p5/ice_p95 en outputs/tabla_ice.csv

## 9. Receta e impacto

### D19. Receta por reglas con evidencia; máximo 3; puede ser ninguno; sin precios

- **Motivo:** Cada producto exige una pista medida (confianza alta/media) o una probabilidad del modelo
- **Alternativa:** Recomendar a todos los productos más rentables (no hay datos de precio ni de ahorro por producto)
- **Cifras:** 32 recomendaciones en 19 hogares; 3 hogares sin producto; EFICIENCIA=4, EPM_A_TU_PUERTA=8, PREPAGO=7, SOLAR=6, SOLAR_BATERIAS=1, SOLAR_COMUNITARIA=6
- **Cómo verificar:** outputs/receta.csv; tests/test_scoring_receta_impacto.py (receta)

### D20. Impacto simulado hora a hora con demanda simultánea; ahorrar y mover por separado; 3 escenarios × 2 puntas

- **Motivo:** Sumar picos individuales sobreestima los MW; mover no ahorra energía
- **Alternativa:** Multiplicar promedios por número de clientes (extrapolación no permitida)
- **Cifras:** Medio 18-21 h: 1.23 MWh/año ahorrados, 53 kWh/año movidos, 0.207 kW evitados en punta; rango bajo-alto 0.23-3.93 MWh/año
- **Cómo verificar:** outputs/impacto_escenarios.csv; tests (mover no cambia energía; demanda simultánea)

### D21. Riesgo por alza = factura con alza > mayor factura pagada a tiempo; agravado si además prob ≥ umbral

- **Motivo:** Es la capacidad de pago demostrada por el propio hogar; la probabilidad sola ya existía sin alza
- **Alternativa:** Contar como riesgo a todo hogar con probabilidad sobre el umbral (marcaría casi a todos)
- **Cifras:** bajo (+5%): 4 en riesgo, 4 agravados; medio (+15%): 9 en riesgo, 7 agravados; alto (+30%): 18 en riesgo, 13 agravados
- **Cómo verificar:** outputs/riesgo_alza.csv; tests/test_scoring_receta_impacto.py::test_riesgo_alza_crece_con_el_alza

### D22. Plan El Niño sobre las categorías del NILM: 10 % de nevera y espera + 5 % del resto en todos los hogares

- **Motivo:** Da una acción concreta por hogar; 10 % es el escenario prudente al aplicarlo a todos
- **Alternativa:** Aplicar el recorte solo a los hogares con EFICIENCIA; usar 20 % como cifra principal
- **Cifras:** recortando 10% de nevera y espera y 5% del resto, los 22 hogares ahorran 248 kWh/mes (7.5%; 3.02 MWh/año = 0.0030 GWh) y evitan 0.41 kW (0.00041 MW) en punta; con un alza de 15% los hogares en riesgo pasan de 9 a 4
- **Cómo verificar:** impact.plan_nino / resumen_nino; outputs/plan_nino.csv; outputs/nino_resumen.csv

## 10. Conclusiones

### D23. Entregables generados

- **Motivo:** Cierre del análisis
- **Alternativa:** —
- **Cifras:** tabla_ice.csv, fichas_clientes.md, impacto_escenarios.csv, riesgo_alza.csv, plan_nino.csv, nino_resumen.csv, desagregacion.csv, receta.csv, resumen.md, decisiones.md y gráficas
- **Cómo verificar:** Carpeta outputs/
