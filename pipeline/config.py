"""Rutas, semilla y especificación de los archivos crudos."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_RAW = ROOT / "data" / "raw"
DATA_INTERIM = ROOT / "data" / "interim"
DATA_PROCESSED = ROOT / "data" / "processed"
MODELS_DIR = ROOT / "models"
OUTPUTS = ROOT / "outputs"

SEED = 42

# ETL (sección 2). Ver CLAUDE.md y notebook para la justificación.
FECHA_CORTE = "2026-09-14"        # foto de dias_mora: due_date + days
DIAS_GRACIA_MORA = 30             # mora = pagada después del día 30 o sin pagar; día 30 = a tiempo
UMBRAL_CAIDA_CONSUMO = 0.25       # día < 25 % de la mediana diaria del hogar
DIAS_MIN_CAIDA = 3                # ... durante al menos 3 días seguidos
HORAS_MIN_AUTOGENERACION = 24     # horas con inyección para declarar la señal
FACTOR_PAGO_ATIPICO = 10          # pago > 10 x la factura más alta = error

# Nombre lógico -> archivo y columnas esperadas (según los CSV entregados).
RAW_FILES = {
    "consumos": {
        "file": "consumos.csv",
        "columns": ["id_service", "date", "cons", "injec", "reactive_in", "reactive_in_ex",
                    "reactive_cap", "reactive_ex", "ia", "ib", "ic", "va", "vb", "vc"],
    },
    "cuentas": {
        "file": "cuentas.csv",
        "columns": ["id_account", "account_category", "id_service"],
    },
    "dias_mora": {
        "file": "dias_mora.csv",
        "columns": ["id_bill", "due_date", "days"],
    },
    "facturas": {
        "file": "facturas.csv",
        "columns": ["id_service", "id_account", "date", "date_expiration", "date_payment",
                    "state", "payment_value", "concepts", "platform_payments"],
    },
    "fecha_pago": {
        "file": "fecha_pago.csv",
        "columns": ["id_bill", "id_service"],
    },
    "portafolio": {
        "file": "portafolio.csv",
        "columns": ["codigo", "producto", "que_es"],
    },
}

# Columnas de identificadores: se leen como texto para no perder formato.
ID_COLUMNS = ["id_service", "id_account", "id_bill", "codigo"]
