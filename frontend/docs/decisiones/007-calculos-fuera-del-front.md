# 007 · El análisis viene del notebook; el front solo agrega lo descriptivo y simula

**Contexto.** El equipo ya tiene un notebook (`notebooks/ritmo_analisis.ipynb` + `pipeline/`) que calcula el ICE, los segmentos, las pistas NILM, la probabilidad de mora, la receta de productos y el plan El Niño, y deja los resultados en `outputs/`. Una primera versión del front recalculaba todo desde los CSV y daba cifras distintas al notebook (por ejemplo, H11 con ICE 46 en la app y 32,8 en el notebook). Eso es un ETL duplicado.

**Decisión.** `scripts/build-data.ts` (Node 24, sin dependencias) solo une y traduce:

| De dónde                                                                 | Qué                                                                                                      |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `outputs/tabla_ice.csv`                                                  | ICE, banda, segmento, 5 subíndices, rango de sensibilidad, probabilidad de mora, kWh/día, autogeneración |
| `outputs/fichas_clientes.md`                                             | Pistas NILM con su confianza y evidencia, consumo permanente, % en punta, facturas con mora              |
| `outputs/receta.csv`                                                     | Hasta 3 productos por hogar con su confianza y evidencia                                                 |
| `outputs/plan_nino.csv`                                                  | Ahorro por eficiencia y por conducta, kWh que salen de la punta, alza con y sin plan                     |
| `outputs/riesgo_alza.csv`                                                | Factura de referencia y mayor factura pagada a tiempo                                                    |
| `outputs/impacto_escenarios.csv`                                         | kW evitados y GWh ahorrados por escenario (bajo, medio, alto)                                            |
| `pipeline/supuestos.py`, `models/mora_config.json`, `outputs/resumen.md` | Horas punta, alzas, adopción, umbral del modelo de mora y ventana común                                  |
| CSV del reto (solo descriptivo)                                          | Perfil de 24 h, semana típica, consumo mes a mes, recibos y pagos                                        |

El front calcula solo:

- **Los simuladores** (`domain/simuladorCliente.ts`, `domain/simuladorNino.ts`): aplican la participación o el cumplimiento que elige la persona sobre las cifras del notebook.
- **La nota de energía del cliente** (`domain/ice.ts`): la misma fórmula del notebook sin el subíndice de pago (ver ADR 006).
- **El orden de atención** (`domain/prioridad.ts`): una regla de presentación sobre dos cifras del notebook.

**Alternativas.**

- Seguir recalculando en el front: dos verdades distintas para el jurado.
- Leer los CSV de `outputs/` en el navegador: no trae los descriptivos (perfiles por hora, recibos) y mezcla formatos.

**Consecuencias.**

- La app muestra las mismas cifras que el notebook. Pruebas: `domain/ice.test.ts` comprueba que la fórmula reproduce el ICE de `tabla_ice.csv`, y `domain/simuladorNino.test.ts` que la regla de riesgo reproduce `riesgo_alza.csv`.
- Las pistas se leen de `fichas_clientes.md`. Si su formato cambia, el script falla con un mensaje claro. Lo ideal es que el notebook exporte también un `pistas.csv`.
- Los textos del diseño se adaptaron al notebook: 5 subíndices (permanente, pago, punta, intensidad, reactiva), bandas bueno, medio y atención, hora punta de 6 a 9 p. m. y segmentos por rasgo.
