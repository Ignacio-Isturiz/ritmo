# Calidad de datos — Ritmo (fase 1)

Generado por `pipeline/quality.py` desde el notebook (sección 1). Datos crudos sin modificar.

## Hallazgos principales

- Hogares: 22 (verificado en consumos, cuentas, facturas y fecha_pago).
- Nulos: solo en facturas.date_payment (68) y facturas.platform_payments (123).
- Duplicados: 0 filas exactas y 0 por llave en las 6 tablas.
- Consumo horario: 0 horas faltantes en total; la medición empieza entre 2025-04-04 y 2025-10-23 y termina el 2026-09-28.
- Horas con todo en cero (consumo y tensión): 2474; 2360 están en la primera semana de 15 hogares (arranque del medidor).
- Columnas siempre en cero: ic, vc (no aportan información).
- Inyección a la red: solo H15 (4052 horas, perfil de día: ya tiene generación propia).
- Tensión: H15, H18, H20 miden una fase a ~240 V; el resto dos fases a ~120 V.
- Tensión en cero con consumo > 0 por más de un día: H03 2025-10-08 a 2025-10-10 (57 h); H18 2025-09-16 a 2025-11-03 (1176 h); H19 2025-10-08 a 2025-10-10 (58 h) (falla del canal de tensión, el consumo sí se registra).
- Consumo cero con tensión normal por más de un día: H11 2026-08-30 a 2026-09-01 (36 h); H11 2026-09-01 a 2026-09-04 (68 h); H11 2026-09-06 a 2026-09-07 (25 h); H11 2026-09-10 a 2026-09-13 (68 h); H11 2026-09-17 a 2026-09-19 (33 h); H11 2026-09-20 a 2026-09-21 (24 h); H11 2026-09-26 a 2026-09-27 (28 h).
- Corriente fase A por encima del percentil 99.9 (32.0 A) en 250 horas; máximo 83.1 A con consumo horario modesto (ia parece una lectura puntual, no un promedio de la hora).
- concepts: 345 de 345 facturas traen la lista repetida 3 veces exactas.
- payment_value vs suma de conceptos sin repetir: 252 cuadran (<= 1 peso), 62 difieren 1-10 pesos (redondeo), 31 difieren más de 10 pesos.
- fecha_pago no tiene fechas: sus columnas son id_bill, id_service.
- dias_mora es una foto al 2026-09-14: due_date + days da siempre esa fecha.
- Cruces: 8 de 9 chequeos pasan; no pasan: Toda factura tiene id_bill en fecha_pago (emparejando por orden).
- Facturas Pendiente aún no vencidas a la fecha de corte: 18 (resultado desconocido).
- platform_payments no cuadra con payment_value en 55 facturas (pagos parciales, un pago que cubre dos facturas, o montos distintos).
- 4 facturas (H02, H09, H11, H17) incluyen un pago idéntico de 22,286,630 pesos el 2026-01-15: más de 10 veces la factura más alta, imposible para un hogar.
- Facturas en mora al corte: 32 de 12 hogares; H15 concentra 14 (incluidas 3 de valor 0).
- Estados inconsistentes: Cancelada con fecha de pago: 5; Pendiente con fecha de pago: 4; Valor 0: 3; Pagada antes de emitirse: 1.
- Codificación: todos UTF-8 válido; con BOM: portafolio.csv.

## Tablas y columnas
| tabla | columna | tipo | filas | nulos | pct_nulos | unicos | ejemplo |
|---|---|---|---|---|---|---|---|
| consumos | id_service | string | 249450 | 0 | 0.00 | 22 | H01 |
| consumos | date | str | 249450 | 0 | 0.00 | 13015 | 2025-10-06 16:00:00 |
| consumos | cons | float64 | 249450 | 0 | 0.00 | 197 | 0.13 |
| consumos | injec | float64 | 249450 | 0 | 0.00 | 75 | 0.0 |
| consumos | reactive_in | float64 | 249450 | 0 | 0.00 | 78 | 0.01 |
| consumos | reactive_in_ex | float64 | 249450 | 0 | 0.00 | 152 | 0.0 |
| consumos | reactive_cap | float64 | 249450 | 0 | 0.00 | 30 | 0.02 |
| consumos | reactive_ex | float64 | 249450 | 0 | 0.00 | 156 | 0.02 |
| consumos | ia | float64 | 249450 | 0 | 0.00 | 1989 | 0.12 |
| consumos | ib | float64 | 249450 | 0 | 0.00 | 1735 | 0.67 |
| consumos | ic | int64 | 249450 | 0 | 0.00 | 1 | 0 |
| consumos | va | int64 | 249450 | 0 | 0.00 | 71 | 114 |
| consumos | vb | int64 | 249450 | 0 | 0.00 | 32 | 112 |
| consumos | vc | int64 | 249450 | 0 | 0.00 | 1 | 0 |
| cuentas | id_account | string | 22 | 0 | 0.00 | 22 | C01 |
| cuentas | account_category | str | 22 | 0 | 0.00 | 1 | Natural |
| cuentas | id_service | string | 22 | 0 | 0.00 | 22 | H08 |
| dias_mora | id_bill | string | 32 | 0 | 0.00 | 32 | F0007 |
| dias_mora | due_date | str | 32 | 0 | 0.00 | 19 | 2025-06-18 |
| dias_mora | days | int64 | 32 | 0 | 0.00 | 19 | 453 |
| facturas | id_service | string | 345 | 0 | 0.00 | 22 | H01 |
| facturas | id_account | string | 345 | 0 | 0.00 | 22 | C08 |
| facturas | date | str | 345 | 0 | 0.00 | 39 | 2025-11-13 |
| facturas | date_expiration | str | 345 | 0 | 0.00 | 39 | 2025-11-21 |
| facturas | date_payment | str | 345 | 68 | 19.70 | 153 | 2025-11-21 |
| facturas | state | str | 345 | 0 | 0.00 | 3 | Pagada |
| facturas | payment_value | float64 | 345 | 0 | 0.00 | 343 | 25018.32 |
| facturas | concepts | str | 345 | 0 | 0.00 | 345 | [{'concept': 'Subsidios', 'quantity': 1, |
| facturas | platform_payments | str | 345 | 123 | 35.70 | 218 | [{'date': '2025-12-18', 'method': 'pse', |
| fecha_pago | id_bill | string | 324 | 0 | 0.00 | 324 | F0001 |
| fecha_pago | id_service | string | 324 | 0 | 0.00 | 22 | H11 |
| portafolio | codigo | string | 6 | 0 | 0.00 | 6 | EFICIENCIA |
| portafolio | producto | str | 6 | 0 | 0.00 | 6 | Eficiencia energética (diagnóstico energ |
| portafolio | que_es | str | 6 | 0 | 0.00 | 6 | Visita técnica que identifica dónde se p |

## Duplicados
| tabla | filas | duplicados_exactos | llave | duplicados_llave |
|---|---|---|---|---|
| consumos | 249450 | 0 | id_service + date | 0 |
| cuentas | 22 | 0 | id_account | 0 |
| dias_mora | 32 | 0 | id_bill | 0 |
| facturas | 345 | 0 | id_service + date | 0 |
| fecha_pago | 324 | 0 | id_bill | 0 |
| portafolio | 6 | 0 | codigo | 0 |

## Rangos numéricos
| tabla | columna | min | p01 | mediana | p99 | max | negativos | ceros | constante |
|---|---|---|---|---|---|---|---|---|---|
| consumos | cons | 0.00 | 0.00 | 0.17 | 0.85 | 2.81 | 0 | 4937 | False |
| consumos | injec | 0.00 | 0.00 | 0.00 | 0.14 | 0.75 | 0 | 245398 | False |
| consumos | reactive_in | 0.00 | 0.00 | 0.04 | 0.32 | 0.85 | 0 | 40171 | False |
| consumos | reactive_in_ex | 0.00 | 0.00 | 0.00 | 0.14 | 0.45 | 0 | 177599 | False |
| consumos | reactive_cap | 0.00 | 0.00 | 0.01 | 0.13 | 0.37 | 0 | 99535 | False |
| consumos | reactive_ex | 0.00 | 0.00 | 0.02 | 0.15 | 0.45 | 0 | 43987 | False |
| consumos | ia | 0.00 | 0.00 | 0.79 | 8.18 | 83.12 | 0 | 7169 | False |
| consumos | ib | 0.00 | 0.00 | 0.24 | 6.80 | 50.97 | 0 | 77051 | False |
| consumos | ic | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0 | 249450 | True |
| consumos | va | 0.00 | 0.00 | 120.00 | 246.00 | 254.00 | 0 | 3782 | False |
| consumos | vb | 0.00 | 0.00 | 118.00 | 124.00 | 130.00 | 0 | 40151 | False |
| consumos | vc | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0 | 249450 | True |
| dias_mora | days | 25.00 | 25.00 | 148.50 | 443.70 | 453.00 | 0 | 0 | False |
| facturas | payment_value | 0.00 | 1,225.01 | 109,052.72 | 209,471.04 | 226,135.05 | 0 | 3 | False |

## Fechas
| tabla | columna | min | max | nulos | no_interpretables |
|---|---|---|---|---|---|
| consumos | date | 2025-04-04 12:00 | 2026-09-28 18:00 | 0 | 0 |
| dias_mora | due_date | 2025-06-18 | 2026-08-20 | 0 | 0 |
| facturas | date | 2025-05-13 | 2026-09-11 | 0 | 0 |
| facturas | date_expiration | 2025-05-21 | 2026-09-18 | 0 | 0 |
| facturas | date_payment | 2025-05-13 | 2026-09-13 | 68 | 0 |

## Valores categóricos
| tabla | columna | valor | n |
|---|---|---|---|
| facturas | state | Pagada | 268 |
| facturas | state | Pendiente | 50 |
| facturas | state | Cancelada | 27 |
| cuentas | account_category | Natural | 22 |

## Cobertura de consumo por hogar
| id_service | inicio | fin | presentes | ts_duplicados | esperadas | faltantes | dias | h_todo_cero | h_cons0_con_tension | h_sin_tension_con_cons | h_inyecta | h_cero_inicio_serie | va_mediana | vb_mediana | kwh_dia_mediano |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H01 | 2025-10-06 16:00 | 2026-09-28 15:00 | 8568 | 0 | 8568 | 0 | 357 | 3 | 0 | 0 | 0 | 0 | 118.00 | 116.00 | 2.04 |
| H02 | 2025-10-01 13:00 | 2026-09-28 15:00 | 8691 | 0 | 8691 | 0 | 362 | 2 | 81 | 0 | 0 | 0 | 121.00 | 120.00 | 3.40 |
| H03 | 2025-10-03 09:00 | 2026-09-28 15:00 | 8647 | 0 | 8647 | 0 | 360 | 3 | 0 | 57 | 0 | 0 | 121.00 | 121.00 | 3.87 |
| H04 | 2025-09-09 18:00 | 2026-09-28 15:00 | 9214 | 0 | 9214 | 0 | 384 | 2 | 0 | 0 | 0 | 0 | 121.00 | 120.00 | 4.10 |
| H05 | 2025-04-04 18:00 | 2026-09-28 15:00 | 13006 | 0 | 13006 | 0 | 542 | 172 | 1 | 0 | 0 | 166 | 116.00 | 118.00 | 3.74 |
| H06 | 2025-10-23 08:00 | 2026-09-28 15:00 | 8168 | 0 | 8168 | 0 | 340 | 3 | 0 | 0 | 0 | 0 | 116.00 | 118.00 | 4.44 |
| H07 | 2025-05-07 12:00 | 2026-09-28 15:00 | 12220 | 0 | 12220 | 0 | 509 | 146 | 2 | 0 | 0 | 140 | 116.00 | 118.00 | 3.81 |
| H08 | 2025-05-02 10:00 | 2026-09-28 15:00 | 12342 | 0 | 12342 | 0 | 514 | 175 | 1 | 0 | 0 | 169 | 121.00 | 120.00 | 3.77 |
| H09 | 2025-05-02 10:00 | 2026-09-28 16:00 | 12343 | 0 | 12343 | 0 | 514 | 171 | 1 | 0 | 0 | 167 | 122.00 | 120.00 | 6.64 |
| H10 | 2025-04-04 12:00 | 2026-09-28 16:00 | 13013 | 0 | 13013 | 0 | 542 | 153 | 3 | 0 | 0 | 147 | 121.00 | 120.00 | 5.16 |
| H11 | 2025-04-04 18:00 | 2026-09-28 16:00 | 13007 | 0 | 13007 | 0 | 542 | 171 | 652 | 0 | 0 | 168 | 120.00 | 121.00 | 4.95 |
| H12 | 2025-05-07 12:00 | 2026-09-28 16:00 | 12221 | 0 | 12221 | 0 | 509 | 148 | 0 | 0 | 0 | 142 | 118.00 | 116.00 | 5.28 |
| H13 | 2025-05-07 11:00 | 2026-09-28 16:00 | 12222 | 0 | 12222 | 0 | 509 | 151 | 1 | 0 | 0 | 145 | 120.00 | 121.00 | 6.04 |
| H14 | 2025-04-04 14:00 | 2026-09-28 16:00 | 13011 | 0 | 13011 | 0 | 542 | 169 | 1 | 0 | 0 | 164 | 120.00 | 122.00 | 6.32 |
| H15 | 2025-05-16 11:00 | 2026-09-28 17:00 | 12007 | 0 | 12007 | 0 | 500 | 138 | 1714 | 16 | 4052 | 133 | 234.00 | 0.00 | 3.15 |
| H16 | 2025-05-05 12:00 | 2026-09-28 10:00 | 12263 | 0 | 12263 | 0 | 511 | 174 | 1 | 0 | 0 | 169 | 122.00 | 120.00 | 3.87 |
| H17 | 2025-05-02 13:00 | 2026-09-28 17:00 | 12341 | 0 | 12341 | 0 | 514 | 173 | 1 | 0 | 0 | 167 | 121.00 | 120.00 | 4.40 |
| H18 | 2025-04-04 12:00 | 2026-09-28 17:00 | 13014 | 0 | 13014 | 0 | 542 | 188 | 1 | 1176 | 0 | 173 | 240.00 | 0.00 | 5.88 |
| H19 | 2025-10-03 09:00 | 2026-09-28 17:00 | 8649 | 0 | 8649 | 0 | 360 | 6 | 0 | 58 | 0 | 0 | 118.00 | 116.00 | 7.36 |
| H20 | 2025-04-04 13:00 | 2026-09-28 17:00 | 13013 | 0 | 13013 | 0 | 542 | 146 | 1 | 0 | 0 | 141 | 242.00 | 0.00 | 7.02 |
| H21 | 2025-05-05 10:00 | 2026-09-28 18:00 | 12273 | 0 | 12273 | 0 | 511 | 175 | 1 | 0 | 0 | 169 | 118.00 | 116.00 | 7.40 |
| H22 | 2025-09-09 18:00 | 2026-09-28 18:00 | 9217 | 0 | 9217 | 0 | 384 | 5 | 0 | 0 | 0 | 0 | 116.00 | 118.00 | 6.41 |

## Anomalías de consumo
### Tramos con todo en cero (consumo y tensión), de 24 h o más
| id_service | inicio | fin | horas | posicion |
|---|---|---|---|---|
| H05 | 2025-04-04 18:00 | 2025-04-11 15:00 | 166 | inicio_serie |
| H07 | 2025-05-07 12:00 | 2025-05-13 07:00 | 140 | inicio_serie |
| H08 | 2025-05-02 10:00 | 2025-05-09 10:00 | 169 | inicio_serie |
| H09 | 2025-05-02 10:00 | 2025-05-09 08:00 | 167 | inicio_serie |
| H10 | 2025-04-04 12:00 | 2025-04-10 14:00 | 147 | inicio_serie |
| H11 | 2025-04-04 18:00 | 2025-04-11 17:00 | 168 | inicio_serie |
| H12 | 2025-05-07 12:00 | 2025-05-13 09:00 | 142 | inicio_serie |
| H13 | 2025-05-07 11:00 | 2025-05-13 11:00 | 145 | inicio_serie |
| H14 | 2025-04-04 14:00 | 2025-04-11 09:00 | 164 | inicio_serie |
| H15 | 2025-05-16 11:00 | 2025-05-21 23:00 | 133 | inicio_serie |
| H16 | 2025-05-05 12:00 | 2025-05-12 12:00 | 169 | inicio_serie |
| H17 | 2025-05-02 13:00 | 2025-05-09 11:00 | 167 | inicio_serie |
| H18 | 2025-04-04 12:00 | 2025-04-11 16:00 | 173 | inicio_serie |
| H20 | 2025-04-04 13:00 | 2025-04-10 09:00 | 141 | inicio_serie |
| H21 | 2025-05-05 10:00 | 2025-05-12 10:00 | 169 | inicio_serie |

### Consumo cero con tensión normal (24 h o más)
| id_service | inicio | fin | horas | posicion |
|---|---|---|---|---|
| H11 | 2026-08-30 20:00 | 2026-09-01 07:00 | 36 | intermedio |
| H11 | 2026-09-01 23:00 | 2026-09-04 18:00 | 68 | intermedio |
| H11 | 2026-09-06 18:00 | 2026-09-07 18:00 | 25 | intermedio |
| H11 | 2026-09-10 22:00 | 2026-09-13 17:00 | 68 | intermedio |
| H11 | 2026-09-17 22:00 | 2026-09-19 06:00 | 33 | intermedio |
| H11 | 2026-09-20 20:00 | 2026-09-21 19:00 | 24 | intermedio |
| H11 | 2026-09-26 15:00 | 2026-09-27 18:00 | 28 | intermedio |

### Tensión cero con consumo (24 h o más)
| id_service | inicio | fin | horas | posicion |
|---|---|---|---|---|
| H03 | 2025-10-08 | 2025-10-10 08:00 | 57 | intermedio |
| H18 | 2025-09-16 | 2025-11-03 23:00 | 1176 | intermedio |
| H19 | 2025-10-08 | 2025-10-10 09:00 | 58 | intermedio |

### Configuración de tensión
| id_service | va_mediana | vb_mediana | pct_vb_cero | tipo |
|---|---|---|---|---|
| H01 | 118.00 | 116.00 | 0.00 | dos fases ~120 V |
| H02 | 121.00 | 120.00 | 0.00 | dos fases ~120 V |
| H03 | 121.00 | 121.00 | 0.70 | dos fases ~120 V |
| H04 | 121.00 | 120.00 | 0.00 | dos fases ~120 V |
| H05 | 116.00 | 118.00 | 0.00 | dos fases ~120 V |
| H06 | 116.00 | 118.00 | 0.00 | dos fases ~120 V |
| H07 | 116.00 | 118.00 | 0.00 | dos fases ~120 V |
| H08 | 121.00 | 120.00 | 0.00 | dos fases ~120 V |
| H09 | 122.00 | 120.00 | 0.00 | dos fases ~120 V |
| H10 | 121.00 | 120.00 | 0.00 | dos fases ~120 V |
| H11 | 120.00 | 121.00 | 0.00 | dos fases ~120 V |
| H12 | 118.00 | 116.00 | 0.00 | dos fases ~120 V |
| H13 | 120.00 | 121.00 | 0.00 | dos fases ~120 V |
| H14 | 120.00 | 122.00 | 0.00 | dos fases ~120 V |
| H15 | 234.00 | 0.00 | 100.00 | una fase ~240 V |
| H16 | 122.00 | 120.00 | 0.00 | dos fases ~120 V |
| H17 | 121.00 | 120.00 | 0.00 | dos fases ~120 V |
| H18 | 240.00 | 0.00 | 100.00 | una fase ~240 V |
| H19 | 118.00 | 116.00 | 0.70 | dos fases ~120 V |
| H20 | 242.00 | 0.00 | 100.00 | una fase ~240 V |
| H21 | 118.00 | 116.00 | 0.00 | dos fases ~120 V |
| H22 | 116.00 | 118.00 | 0.00 | dos fases ~120 V |

### Picos de corriente fase A (> 32.0 A)
| id_service | horas | ia_max | cons_mediano |
|---|---|---|---|
| H01 | 3 | 37.35 | 0.43 |
| H12 | 95 | 40.26 | 0.37 |
| H15 | 14 | 38.50 | 0.24 |
| H20 | 138 | 83.12 | 0.61 |

### Perfil horario de inyección (kWh medio por hora)
| hora | H15 |
|---|---|
| 0 | 0.000 |
| 1 | 0.000 |
| 2 | 0.000 |
| 3 | 0.000 |
| 4 | 0.000 |
| 5 | 0.000 |
| 6 | 0.000 |
| 7 | 0.000 |
| 8 | 0.007 |
| 9 | 0.063 |
| 10 | 0.163 |
| 11 | 0.263 |
| 12 | 0.324 |
| 13 | 0.320 |
| 14 | 0.284 |
| 15 | 0.218 |
| 16 | 0.137 |
| 17 | 0.049 |
| 18 | 0.003 |
| 19 | 0.000 |
| 20 | 0.000 |
| 21 | 0.000 |
| 22 | 0.000 |
| 23 | 0.000 |

## Cruces entre tablas
| chequeo | ok | detalle |
|---|---|---|
| Mismos hogares en consumos, cuentas, facturas y fecha_pago | True | 22 hogares; consumos=22, cuentas=22, facturas=22, fecha_pago=22 |
| cuentas es 1 a 1 (una cuenta por hogar) | True | 22 cuentas, 22 hogares |
| facturas.id_account coincide con cuentas | True | 0 discrepancias |
| Toda factura de dias_mora existe en fecha_pago | True | 32 facturas en mora; 0 sin pareja |
| dias_mora -> fecha_pago -> facturas (id_service, due_date = date_expiration) | True | 32 de 32 cruzan con exactamente una factura |
| (id_service, date_expiration) es único en facturas | True | 0 repetidos |
| En dias_mora, el n-ésimo id_bill del hogar es su n-ésima factura por fecha | True | 32 de 32 coinciden |
| Toda factura tiene id_bill en fecha_pago (emparejando por orden) | False | 345 facturas vs 324 id_bill; 21 facturas sin id_bill (emitidas 2026-09-08 a 2026-09-11) |
| Ninguna factura se emite antes de que empiece la medición del hogar | True | 0 facturas emitidas antes del primer consumo medido |

### Facturas en mora (dias_mora) cruzadas con facturas — foto al 2026-09-14
| id_bill | id_service | due_date | days | state | date | date_payment | payment_value |
|---|---|---|---|---|---|---|---|
| F0007 | H15 | 2025-06-18 | 453 | Pendiente | 2025-06-10 | 2025-08-25 | 31,994.87 |
| F0021 | H15 | 2025-07-18 | 423 | Pendiente | 2025-07-10 |  | 41,776.75 |
| F0048 | H15 | 2025-08-23 | 387 | Pendiente | 2025-08-15 |  | 34,405.79 |
| F0063 | H15 | 2025-09-22 | 357 | Pendiente | 2025-09-14 |  | 36,250.98 |
| F0081 | H15 | 2025-11-20 | 298 | Pendiente | 2025-11-12 |  | 67,056.02 |
| F0124 | H15 | 2025-12-18 | 270 | Pendiente | 2025-12-10 |  | 89,053.19 |
| F0146 | H15 | 2026-01-16 | 241 | Pendiente | 2026-01-08 |  | 95,834.13 |
| F0160 | H20 | 2026-02-19 | 207 | Pendiente | 2026-02-11 | 2026-05-28 | 164,184.53 |
| F0168 | H15 | 2026-02-21 | 205 | Pendiente | 2026-02-13 |  | 92,851.21 |
| F0174 | H02 | 2026-03-18 | 180 | Pendiente | 2026-03-11 |  | 103,967.16 |
| F0187 | H15 | 2026-03-18 | 180 | Pendiente | 2026-03-11 |  | 120,774.27 |
| F0194 | H22 | 2026-03-18 | 180 | Pendiente | 2026-03-11 |  | 173,250.32 |
| F0197 | H02 | 2026-04-17 | 150 | Pendiente | 2026-04-08 |  | 95,411.49 |
| F0198 | H03 | 2026-04-17 | 150 | Pendiente | 2026-04-08 |  | 86,501.36 |
| F0200 | H05 | 2026-04-17 | 150 | Pendiente | 2026-04-08 | 2026-05-07 | 93,477.26 |
| F0215 | H21 | 2026-04-17 | 150 | Pendiente | 2026-04-08 |  | 185,581.91 |
| F0217 | H15 | 2026-04-20 | 147 | Pendiente | 2026-04-13 |  | 124,292.82 |
| F0224 | H06 | 2026-05-15 | 122 | Pendiente | 2026-05-09 |  | 113,706.73 |
| F0228 | H19 | 2026-05-15 | 122 | Pendiente | 2026-05-09 |  | 208,986.91 |
| F0230 | H02 | 2026-05-18 | 119 | Pendiente | 2026-05-11 |  | 108,588.98 |
| F0231 | H03 | 2026-05-18 | 119 | Pendiente | 2026-05-11 |  | 98,861.53 |
| F0232 | H01 | 2026-05-18 | 119 | Pendiente | 2026-05-11 |  | 61,574.21 |
| F0233 | H21 | 2026-05-18 | 119 | Pendiente | 2026-05-11 |  | 196,039.12 |
| F0239 | H15 | 2026-05-21 | 116 | Pendiente | 2026-05-14 |  | 121,560.69 |
| F0253 | H14 | 2026-06-23 | 83 | Pendiente | 2026-06-12 | 2026-06-17 | 150,073.47 |
| F0268 | H15 | 2026-07-01 | 75 | Pendiente | 2026-06-24 |  | 0.00 |
| F0284 | H09 | 2026-07-17 | 59 | Pendiente | 2026-07-10 |  | 125,597.28 |
| F0288 | H15 | 2026-07-17 | 59 | Pendiente | 2026-07-10 |  | 0.00 |
| F0292 | H21 | 2026-07-17 | 59 | Pendiente | 2026-07-10 |  | 140,423.59 |
| F0304 | H01 | 2026-08-20 | 25 | Pendiente | 2026-08-13 |  | 58,165.47 |
| F0306 | H02 | 2026-08-20 | 25 | Pendiente | 2026-08-13 |  | 91,775.27 |
| F0309 | H15 | 2026-08-20 | 25 | Pendiente | 2026-08-13 |  | 0.00 |

## Pistas de CLAUDE.md
### concepts triplicado y cuadre de payment_value
| cuadre | facturas |
|---|---|
| <= 1 peso | 252 |
| 1 a 10 pesos | 62 |
| > 10 pesos | 31 |

Facturas que difieren más de 10 pesos:

| id_service | date | state | payment_value | suma_sin_repetir | diferencia | conceptos |
|---|---|---|---|---|---|---|
| H05 | 2025-07-12 | Pagada | 69,984.29 | 65,684.28 | 4,300.01 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H05 | 2026-02-11 | Pagada | 118,346.49 | 117,846.50 | 499.99 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H07 | 2025-07-12 | Pagada | 1,759.74 | 63,759.72 | -61,999.98 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H07 | 2025-08-13 | Pagada | 73,959.27 | 82,959.33 | -9,000.06 | Alumbrado público, Energía activa, Energía reactiva en exceso, Intereses mora, Subsidios |
| H07 | 2026-02-11 | Cancelada | 85,970.00 | 119,970.01 | -34,000.01 | Ajuste de contribución, Ajuste energía activa, Alumbrado público, Contribución, Energía activa, Energía reactiva en exceso |
| H09 | 2026-02-11 | Pagada | 167,161.94 | 212,161.95 | -45,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H10 | 2025-07-12 | Pagada | 118,067.69 | 113,767.66 | 4,300.03 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H10 | 2026-02-11 | Pagada | 107,609.78 | 147,609.78 | -40,000.00 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Intereses mora, Subsidios |
| H11 | 2025-07-12 | Pagada | 99,936.55 | 95,636.53 | 4,300.02 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H13 | 2025-07-12 | Pagada | 34,775.13 | 106,434.76 | -71,659.63 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H13 | 2026-02-11 | Pagada | 152,377.17 | 199,377.18 | -47,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H14 | 2025-07-12 | Pagada | 130,899.28 | 126,599.25 | 4,300.03 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H14 | 2026-02-11 | Pagada | 127,875.34 | 175,875.34 | -48,000.00 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H15 | 2025-07-10 | Pendiente | 41,776.75 | 42,658.84 | -882.09 | Ajuste alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2025-08-15 | Pendiente | 34,405.79 | 34,571.72 | -165.93 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Excedentes autogeneración Exc2, Intereses mora |
| H15 | 2025-09-14 | Pendiente | 36,250.98 | 36,765.21 | -514.23 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Excedentes autogeneración Exc2, Intereses mora |
| H15 | 2025-10-12 | Pagada | 55,113.98 | 56,540.84 | -1,426.86 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2025-11-12 | Pendiente | 67,056.02 | 68,256.75 | -1,200.73 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2025-12-10 | Pendiente | 89,053.19 | 89,864.56 | -811.37 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2026-01-08 | Pendiente | 95,834.13 | 96,641.12 | -806.99 | Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2026-02-13 | Pendiente | 92,851.21 | 93,890.57 | -1,039.36 | Ajuste energía activa, Alumbrado público, Comercialización excedentes autogeneración, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Intereses mora, Subsidios |
| H15 | 2026-06-24 | Pendiente | 0.00 | -7,043.27 | 7,043.27 | Ajuste energía reactiva en exceso, Alumbrado público, Comercialización excedentes autogeneración, Contribución, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Excedentes autogeneración Exc2, Subsidios |
| H15 | 2026-07-10 | Pendiente | 0.00 | -44,145.85 | 44,145.85 | Ajuste energía reactiva en exceso, Alumbrado público, Comercialización excedentes autogeneración, Contribución, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Excedentes autogeneración Exc2, Subsidios |
| H15 | 2026-08-13 | Pendiente | 0.00 | -23,198.79 | 23,198.79 | Alumbrado público, Comercialización excedentes autogeneración, Contribución, Energía activa, Energía reactiva en exceso, Excedentes autogeneración Exc1, Excedentes autogeneración Exc2, Saldo a favor, Subsidios |
| H17 | 2026-02-11 | Pagada | 98,989.86 | 136,989.87 | -38,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H18 | 2025-07-12 | Pagada | 100,688.83 | 96,388.80 | 4,300.03 | Ajuste alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H18 | 2026-02-11 | Pagada | 132,047.04 | 176,047.05 | -44,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H19 | 2026-02-11 | Pagada | 176,330.15 | 231,330.16 | -55,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Intereses mora, Subsidios |
| H20 | 2026-02-11 | Pendiente | 164,184.53 | 211,184.54 | -47,000.01 | Ajuste energía activa, Ajuste subsidios, Alumbrado público, Energía activa, Energía reactiva en exceso, Intereses mora, Subsidios |
| H22 | 2025-10-15 | Pagada | 804.87 | 78,804.87 | -78,000.00 | Alumbrado público, Energía activa, Energía reactiva en exceso, Subsidios |
| H22 | 2025-11-13 | Pagada | 155,952.73 | 162,952.73 | -7,000.00 | Alumbrado público, Energía activa, Energía reactiva en exceso, Intereses mora, Subsidios |

### Conceptos facturados (sin repetir)
| concepto | facturas | hogares |
|---|---|---|
| Energía activa | 345 | 22 |
| Energía reactiva en exceso | 344 | 22 |
| Subsidios | 319 | 22 |
| Alumbrado público | 311 | 22 |
| Contribución | 173 | 22 |
| Intereses mora | 125 | 20 |
| Ajuste energía reactiva en exceso | 61 | 22 |
| Ajuste subsidios | 38 | 22 |
| Comercialización excedentes autogeneración | 37 | 22 |
| Excedentes autogeneración Exc1 | 37 | 22 |
| Excedentes autogeneración Exc2 | 31 | 22 |
| Ajuste energía activa | 27 | 22 |
| Impuesto seguridad | 22 | 22 |
| Ajuste alumbrado público | 14 | 14 |
| Ajuste interes por mora | 3 | 3 |
| Ajuste de contribución | 1 | 1 |
| Saldo a favor | 1 | 1 |

## Pagos
### Estado vs date_payment
| state | con date_payment | sin date_payment |
|---|---|---|
| Cancelada | 5 | 22 |
| Pagada | 268 | 0 |
| Pendiente | 4 | 46 |

### Estado vs platform_payments
| state | con platform_payments | sin platform_payments |
|---|---|---|
| Cancelada | 1 | 26 |
| Pagada | 218 | 50 |
| Pendiente | 3 | 47 |

### Retraso de pago en facturas Pagada (date_payment - date_expiration)
| retraso_dias | facturas_pagadas |
|---|---|
| a tiempo (<=0) | 142 |
| 1-30 | 86 |
| 31-60 | 18 |
| 61-90 | 7 |
| >90 | 15 |

### Casos raros
| motivo | id_service | date | date_expiration | date_payment | state | payment_value |
|---|---|---|---|---|---|---|
| Pendiente con fecha de pago | H05 | 2026-04-08 | 2026-04-17 | 2026-05-07 | Pendiente | 93,477.26 |
| Pendiente con fecha de pago | H14 | 2026-06-12 | 2026-06-23 | 2026-06-17 | Pendiente | 150,073.47 |
| Pendiente con fecha de pago | H15 | 2025-06-10 | 2025-06-18 | 2025-08-25 | Pendiente | 31,994.87 |
| Pendiente con fecha de pago | H20 | 2026-02-11 | 2026-02-19 | 2026-05-28 | Pendiente | 164,184.53 |
| Cancelada con fecha de pago | H01 | 2026-02-11 | 2026-02-19 | 2026-02-12 | Cancelada | 72,094.57 |
| Cancelada con fecha de pago | H07 | 2026-02-11 | 2026-02-19 | 2026-02-12 | Cancelada | 85,970.00 |
| Cancelada con fecha de pago | H08 | 2025-06-11 | 2025-06-19 | 2025-08-03 | Cancelada | 94,741.93 |
| Cancelada con fecha de pago | H08 | 2025-07-12 | 2025-07-20 | 2025-08-03 | Cancelada | 210,305.63 |
| Cancelada con fecha de pago | H12 | 2026-02-11 | 2026-02-19 | 2026-02-12 | Cancelada | 139,800.19 |
| Pagada antes de emitirse | H13 | 2026-06-24 | 2026-07-01 | 2026-06-18 | Pagada | 116,948.08 |
| Valor 0 | H15 | 2026-06-24 | 2026-07-01 |  | Pendiente | 0.00 |
| Valor 0 | H15 | 2026-07-10 | 2026-07-17 |  | Pendiente | 0.00 |
| Valor 0 | H15 | 2026-08-13 | 2026-08-20 |  | Pendiente | 0.00 |

### Pendientes aún no vencidas a la fecha de corte
| id_service | date | date_expiration | state |
|---|---|---|---|
| H01 | 2026-09-08 | 2026-09-15 | Pendiente |
| H02 | 2026-09-08 | 2026-09-15 | Pendiente |
| H03 | 2026-09-08 | 2026-09-15 | Pendiente |
| H04 | 2026-09-11 | 2026-09-18 | Pendiente |
| H05 | 2026-09-11 | 2026-09-18 | Pendiente |
| H06 | 2026-09-08 | 2026-09-15 | Pendiente |
| H08 | 2026-09-08 | 2026-09-15 | Pendiente |
| H09 | 2026-09-08 | 2026-09-15 | Pendiente |
| H10 | 2026-09-08 | 2026-09-15 | Pendiente |
| H11 | 2026-09-08 | 2026-09-15 | Pendiente |
| H12 | 2026-09-08 | 2026-09-15 | Pendiente |
| H13 | 2026-09-08 | 2026-09-15 | Pendiente |
| H14 | 2026-09-11 | 2026-09-18 | Pendiente |
| H16 | 2026-09-08 | 2026-09-15 | Pendiente |
| H17 | 2026-09-08 | 2026-09-15 | Pendiente |
| H19 | 2026-09-11 | 2026-09-18 | Pendiente |
| H20 | 2026-09-11 | 2026-09-18 | Pendiente |
| H22 | 2026-09-09 | 2026-09-16 | Pendiente |

### Canceladas por mes de emisión
| mes | canceladas |
|---|---|
| 2025-06 | 1 |
| 2025-07 | 1 |
| 2026-02 | 6 |
| 2026-06 | 7 |
| 2026-07 | 12 |

### platform_payments que no cuadra con payment_value (> 1 peso)
| id_service | date | state | payment_value | suma_plataforma | diferencia | n_pagos_plataforma |
|---|---|---|---|---|---|---|
| H02 | 2025-11-13 | Pagada | 65,355.52 | 140,777.82 | 75,422.30 | 1 |
| H02 | 2025-12-10 | Pagada | 75,422.30 | 140,777.82 | 65,355.52 | 1 |
| H02 | 2026-01-07 | Pagada | 84,152.16 | 22,370,782.16 | 22,286,630.00 | 2 |
| H02 | 2026-02-11 | Pagada | 108,901.91 | 108,000.00 | -901.91 | 1 |
| H03 | 2026-07-10 | Pagada | 72,509.81 | 22,000.00 | -50,509.81 | 1 |
| H03 | 2026-08-13 | Pagada | 93,530.11 | 33,531.00 | -59,999.11 | 1 |
| H05 | 2026-04-08 | Pendiente | 93,477.26 | 22,478.00 | -70,999.26 | 1 |
| H05 | 2026-07-08 | Pagada | 101,135.00 | 85,135.00 | -16,000.00 | 1 |
| H06 | 2026-08-13 | Pagada | 94,801.89 | 10,802.00 | -83,999.89 | 1 |
| H07 | 2026-06-12 | Pagada | 85,186.05 | 69,187.00 | -15,999.05 | 1 |
| H07 | 2026-08-13 | Pagada | 57,749.22 | 21,750.00 | -35,999.22 | 1 |
| H07 | 2026-09-08 | Pagada | 61,276.12 | 29,277.00 | -31,999.12 | 1 |
| H08 | 2025-11-13 | Pagada | 86,480.85 | 168,950.26 | 82,469.41 | 1 |
| H08 | 2025-12-10 | Pagada | 82,469.41 | 168,950.26 | 86,480.85 | 1 |
| H08 | 2026-03-11 | Pagada | 95,434.17 | 94,435.00 | -999.17 | 1 |
| H08 | 2026-06-24 | Pagada | 67,445.36 | 51,446.00 | -15,999.36 | 1 |
| H08 | 2026-07-10 | Pagada | 81,807.13 | 45,808.00 | -35,999.13 | 1 |
| H08 | 2026-08-13 | Pagada | 82,605.55 | 50,606.00 | -31,999.55 | 1 |
| H09 | 2026-01-07 | Pagada | 149,667.25 | 22,436,297.25 | 22,286,630.00 | 2 |
| H09 | 2026-06-12 | Pagada | 177,799.81 | 162,800.00 | -14,999.81 | 1 |
| H09 | 2026-08-13 | Pagada | 178,744.49 | 109,745.00 | -68,999.49 | 1 |
| H10 | 2026-06-24 | Pagada | 125,225.30 | 109,226.00 | -15,999.30 | 1 |
| H10 | 2026-07-10 | Pagada | 97,718.13 | 61,719.00 | -35,999.13 | 1 |
| H10 | 2026-08-13 | Pagada | 123,333.16 | 91,334.00 | -31,999.16 | 1 |
| H11 | 2026-01-07 | Pagada | 121,546.27 | 22,408,176.27 | 22,286,630.00 | 2 |
| H11 | 2026-06-24 | Pagada | 93,525.70 | 77,526.00 | -15,999.70 | 1 |
| H11 | 2026-07-10 | Pagada | 101,075.40 | 65,076.00 | -35,999.40 | 1 |
| H11 | 2026-08-13 | Pagada | 105,792.24 | 73,793.00 | -31,999.24 | 1 |
| H12 | 2026-06-24 | Pagada | 109,052.72 | 93,053.00 | -15,999.72 | 1 |
| H12 | 2026-07-17 | Pagada | 96,448.79 | 60,449.00 | -35,999.79 | 1 |
| H12 | 2026-08-13 | Pagada | 109,936.70 | 77,937.00 | -31,999.70 | 1 |
| H13 | 2026-07-10 | Pagada | 124,332.01 | 108,333.00 | -15,999.01 | 1 |
| H13 | 2026-08-13 | Pagada | 129,206.09 | 93,207.00 | -35,999.09 | 1 |
| H14 | 2026-06-12 | Pendiente | 150,073.47 | 134,074.00 | -15,999.47 | 1 |
| H14 | 2026-07-10 | Pagada | 121,319.17 | 59,320.00 | -61,999.17 | 1 |
| H14 | 2026-08-13 | Pagada | 132,323.20 | 100,324.00 | -31,999.20 | 1 |
| H16 | 2025-11-13 | Pagada | 85,871.20 | 161,820.48 | 75,949.28 | 1 |
| H16 | 2025-12-10 | Pagada | 75,949.28 | 161,820.48 | 85,871.20 | 1 |
| H16 | 2026-01-07 | Pagada | 91,873.82 | 166,130.50 | 74,256.68 | 1 |
| H16 | 2026-02-17 | Pagada | 74,256.68 | 166,130.50 | 91,873.82 | 1 |
| H16 | 2026-04-08 | Pagada | 95,139.80 | 10,140.00 | -84,999.80 | 1 |
| H16 | 2026-08-13 | Pagada | 104,690.35 | 20,691.00 | -83,999.35 | 1 |
| H17 | 2026-01-07 | Pagada | 109,864.51 | 22,396,494.51 | 22,286,630.00 | 2 |
| H17 | 2026-06-24 | Pagada | 92,176.88 | 76,177.00 | -15,999.88 | 1 |
| H17 | 2026-07-10 | Pagada | 82,579.04 | 46,580.00 | -35,999.04 | 1 |
| H17 | 2026-08-13 | Pagada | 110,620.66 | 78,621.00 | -31,999.66 | 1 |
| H18 | 2026-08-13 | Pagada | 146,000.40 | 62,001.00 | -83,999.40 | 1 |
| H19 | 2026-06-12 | Pagada | 206,811.00 | 154,811.00 | -52,000.00 | 1 |
| H19 | 2026-08-13 | Pagada | 226,135.05 | 194,136.00 | -31,999.05 | 1 |
| H20 | 2026-06-12 | Pagada | 174,433.05 | 158,434.00 | -15,999.05 | 1 |
| H20 | 2026-07-10 | Pagada | 145,321.80 | 109,322.00 | -35,999.80 | 1 |
| H20 | 2026-08-13 | Pagada | 174,858.06 | 142,859.00 | -31,999.06 | 1 |
| H21 | 2026-08-13 | Pagada | 172,711.56 | 72,712.00 | -99,999.56 | 1 |
| H21 | 2026-09-08 | Pagada | 171,634.59 | 136,635.00 | -34,999.59 | 1 |
| H22 | 2026-08-13 | Pagada | 151,999.61 | 69,000.00 | -82,999.61 | 1 |

### Pagos individuales atípicos (> 10 veces la factura más alta)
| id_service | date | payment_value | fecha_pago_plataforma | valor_pago |
|---|---|---|---|---|
| H02 | 2026-01-07 | 84,152.16 | 2026-01-15 | 22,286,630.00 |
| H09 | 2026-01-07 | 149,667.25 | 2026-01-15 | 22,286,630.00 |
| H11 | 2026-01-07 | 121,546.27 | 2026-01-15 | 22,286,630.00 |
| H17 | 2026-01-07 | 109,864.51 | 2026-01-15 | 22,286,630.00 |

## Codificación de archivos
| archivo | bytes | bom_utf8 | utf8_valido |
|---|---|---|---|
| consumos.csv | 18837046 | False | True |
| cuentas.csv | 414 | False | True |
| dias_mora.csv | 719 | False | True |
| facturas.csv | 870992 | False | True |
| fecha_pago.csv | 3584 | False | True |
| portafolio.csv | 927 | True | True |
