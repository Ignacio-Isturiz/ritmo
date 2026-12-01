"""Bitácora de decisiones: se escribe en outputs/decisiones.md.

Cada decisión lleva: sección, decisión, motivo, alternativa, cifras y cómo verificarla.
Las cifras se pasan desde el código para que coincidan con los resultados.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd


@dataclass
class Bitacora:
    ruta: Path
    filas: list = field(default_factory=list)

    def anotar(self, seccion: str, decision: str, motivo: str, alternativa: str, cifras: str, verificar: str):
        self.filas.append({"seccion": seccion, "decision": decision, "motivo": motivo,
                           "alternativa": alternativa, "cifras": cifras, "verificar": verificar})
        self.guardar()

    def tabla(self) -> pd.DataFrame:
        return pd.DataFrame(self.filas)

    def guardar(self) -> Path:
        ruta = Path(self.ruta)
        ruta.parent.mkdir(parents=True, exist_ok=True)
        partes = ["# Decisiones del proyecto Ritmo", "",
                  "Generado por el notebook (`pipeline/decisiones.py`). Las cifras salen del código.", ""]
        seccion = None
        for i, d in enumerate(self.filas, 1):
            if d["seccion"] != seccion:
                seccion = d["seccion"]
                partes += [f"## {seccion}", ""]
            partes += [f"### D{i}. {d['decision']}", "",
                       f"- **Motivo:** {d['motivo']}",
                       f"- **Alternativa:** {d['alternativa']}",
                       f"- **Cifras:** {d['cifras']}",
                       f"- **Cómo verificar:** {d['verificar']}", ""]
        ruta.write_text("\n".join(partes), encoding="utf-8")
        return ruta
