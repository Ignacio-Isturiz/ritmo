"""TODOS los supuestos del proyecto en un solo lugar.

Nada de lo que está aquí sale de los datos: son valores de trabajo con escenarios,
marcados como SUPUESTOS. Cambiar un valor aquí cambia todos
los resultados que lo usan (variables de punta, impacto, riesgo por alza).

Lo que SÍ sale de los datos (y por eso no está aquí): la tarifa observada de energía
activa (unit_value en las facturas) y el consumo medido.
"""

ESTADO = "supuesto"
ESCENARIO_CENTRAL = "medio"

SUPUESTOS = {
    "horas_punta": {
        "descripcion": "Horas del día consideradas punta (hora de inicio de cada intervalo horario)",
        "escenarios": {"18-21 h": [18, 19, 20], "19-22 h": [19, 20, 21]},
        "central": "18-21 h",
        "estado": ESTADO,
        "nota": "La demanda conjunta de los 22 hogares es máxima entre 19 y 22 h; se reportan ambos.",
    },
    "alza_tarifa": {
        "descripcion": "Alza de la tarifa de energía por El Niño (fracción sobre la tarifa observada)",
        "escenarios": {"bajo": 0.05, "medio": 0.15, "alto": 0.30},
        "estado": ESTADO,
    },
    "adopcion": {
        "descripcion": "Fracción de hogares con la recomendación que la adoptan",
        "escenarios": {"bajo": 0.10, "medio": 0.25, "alto": 0.50},
        "estado": ESTADO,
    },
    "reduccion_carga_permanente": {
        "descripcion": "Fracción que cada hogar reduce de nevera y aparatos en espera (categoría base del NILM; AHORRA energía)",
        "escenarios": {"bajo": 0.10, "medio": 0.20, "alto": 0.30},
        "estado": ESTADO,
    },
    "desplazamiento_punta": {
        "descripcion": "Fracción del consumo en punta que se MUEVE a otras horas (no ahorra energía)",
        "escenarios": {"bajo": 0.05, "medio": 0.10, "alto": 0.20},
        "estado": ESTADO,
    },
    "destino_desplazamiento": {
        "descripcion": "Horas a las que se mueve el consumo sacado de punta (mismo día)",
        "escenarios": {"bajo": [0, 1, 2, 3, 4, 5], "medio": [0, 1, 2, 3, 4, 5], "alto": [0, 1, 2, 3, 4, 5]},
        "estado": ESTADO,
    },
    "ahorro_conducta_nino": {
        "descripcion": "Ahorro voluntario del consumo no permanente durante El Niño (AHORRA energía)",
        "escenarios": {"bajo": 0.02, "medio": 0.05, "alto": 0.10},
        "estado": ESTADO,
    },
}


# El plan El Niño que se muestra aplica la reducción prudente (10 %); 20 % y 30 % se reportan al lado.
ESCENARIO_REDUCCION_PLAN = "bajo"


def valor(nombre: str, escenario: str | None = None):
    s = SUPUESTOS[nombre]
    if nombre == "horas_punta":
        return s["escenarios"][escenario or s["central"]]
    return s["escenarios"][escenario or ESCENARIO_CENTRAL]


def horas_punta(escenario: str | None = None) -> list[int]:
    return valor("horas_punta", escenario)


def tabla():
    import pandas as pd
    filas = []
    for k, s in SUPUESTOS.items():
        for esc, v in s["escenarios"].items():
            filas.append({"supuesto": k, "escenario": esc, "valor": str(v), "estado": s["estado"],
                          "descripcion": s["descripcion"]})
    return pd.DataFrame(filas)
