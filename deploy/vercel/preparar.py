"""Arma deploy/vercel/ritmo/ con SOLO lo que se sube a Vercel (lista blanca).

Uso (desde la raíz):  python deploy/vercel/preparar.py
data/raw y .env nunca se copian.
"""
import shutil
import subprocess
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
DESTINO = AQUI / "ritmo"

# origen (relativo a la raíz) -> destino dentro del paquete, patrones de archivo
COPIAS = [
    ("backend/app", "app", ["**/*.py"]),
    ("pipeline", "pipeline", ["**/*.py"]),
    ("outputs", "outputs", ["*.csv"]),
    ("models", "models", ["*.json"]),
    # solo las tablas que lee el chat
    ("data/interim", "data/interim", [f"{n}.parquet" for n in
                                      ("consumos", "facturas", "facturas_conceptos", "pagos_plataforma",
                                       "portafolio")]),
    ("data/processed", "data/processed", ["*.parquet"]),
    ("frontend/dist", "web", ["**/*"]),
]


def main() -> None:
    npm = shutil.which("npm")
    if npm is None:
        raise SystemExit("No se encontró npm.")
    subprocess.run([npm, "run", "build"], cwd=RAIZ / "frontend", check=True)

    DESTINO.mkdir(exist_ok=True)
    for viejo in DESTINO.iterdir():
        if viejo.name == ".vercel":  # guarda el enlace con el proyecto de Vercel
            continue
        shutil.rmtree(viejo) if viejo.is_dir() else viejo.unlink()

    for origen, destino, patrones in COPIAS:
        base = RAIZ / origen
        archivos = [a for p in patrones for a in base.glob(p) if a.is_file()]
        if not archivos:
            raise SystemExit(f"No hay archivos en {origen}: ejecuta antes el notebook.")
        for archivo in archivos:
            final = DESTINO / destino / archivo.relative_to(base)
            final.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(archivo, final)

    for nombre in ("index.py", "requirements.txt", ".python-version", "vercel.json"):
        shutil.copy2(AQUI / nombre, DESTINO / nombre)
    (DESTINO / ".vercelignore").write_text(".env*\n__pycache__\n*.pyc\n", encoding="utf-8")

    total = sum(a.stat().st_size for a in DESTINO.rglob("*") if a.is_file()) / 1e6
    print(f"Listo: {DESTINO} ({total:.1f} MB)")


if __name__ == "__main__":
    main()
