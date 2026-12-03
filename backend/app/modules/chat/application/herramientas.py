"""Herramientas del chat. Los datos de cada gráfica y tabla salen de aquí: el modelo no los escribe.

`Caja.ejecutar` devuelve (texto para el modelo, bloques para la pantalla, es_error).
"""
import json
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.modules.chat.application import modelos
from app.modules.chat.infrastructure.consultas import Base, ConsultaInvalida
from app.modules.chat.infrastructure.datos import Fuentes, tablas_cliente

Proporcion = Annotated[float, Field(ge=0, le=1)]
Alza = Annotated[float, Field(ge=0, le=1, description="Alza de tarifa como fracción: 0.15 = +15 %")]
Ilustracion = Literal["casa", "casa_paneles", "casa_noche", "casa_paneles_noche", "barrio",
                      "base", "punta", "potencia", "motores", "diurno", "solar"]


class _Entrada(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ConsultarDatos(_Entrada):
    sql: str = Field(description="Una sola consulta SELECT en dialecto DuckDB")
    fuente: str = Field(description="De dónde salen las cifras, en palabras simples")


class MostrarGrafica(_Entrada):
    tipo: Literal["barras", "lineas", "dispersion", "calor", "medidor"]
    titulo: str
    sql: str = Field(description="SELECT que produce los datos de la gráfica (máximo 500 filas)")
    x: str = Field(description="Columna del eje X (en medidor: la columna con el valor de 0 a 100)")
    y: list[str] = Field(default_factory=list, description="Columnas numéricas a dibujar; en calor: [eje Y, valor]")
    unidad: str = ""
    fuente: str


class MostrarIlustracion(_Entrada):
    nombre: Ilustracion
    pie: str = Field(description="Frase corta bajo la ilustración, sin cifras nuevas")
    hogar: str | None = None


class GraficaSeccion(_Entrada):
    grafica: Literal["barras", "lineas", "dispersion"]
    x: str
    y: list[str] = Field(min_length=1)
    unidad: str = ""


class Seccion(_Entrada):
    titulo: str
    texto: str
    sql: str | None = Field(default=None, description="SELECT opcional cuya tabla acompaña la sección")
    grafica: GraficaSeccion | None = Field(default=None, description="Gráfica de la tabla de esta sección")


class CrearInforme(_Entrada):
    titulo: str
    secciones: list[Seccion] = Field(min_length=1, max_length=12)
    formatos: list[Literal["pdf", "xlsx"]] = Field(default_factory=lambda: ["pdf", "xlsx"])


class RiesgoMora(_Entrada):
    hogar: str
    cambios: dict[str, float] | None = Field(
        default=None, description="Escenario «¿qué pasa si?»: valores nuevos de variables del modelo o valor_factura")


class SimularNino(_Entrada):
    reduccion_base: Proporcion = Field(default=0.10, description="Recorte de nevera y aparatos en espera")
    cumplimiento: Proporcion = Field(default=1.0, description="Parte del plan que cumplen las casas")
    alza: Alza = 0.15


class SimularMiPlan(_Entrada):
    cumplimiento: Proporcion = 1.0
    alza: Alza = 0.15


VistaEpm = Literal["panel", "alertas", "hogares", "productos", "ficha", "nino", "nino_donde", "nino_quien",
                   "prioridades", "prioridades_rinde", "patrones_curvas", "patrones_semana", "patrones_calor",
                   "patrones_meses", "relaciones", "relaciones_reactiva", "datos_calidad", "datos_pesos", "reportes"]
VistaCliente = Literal["inicio", "consumo_cuando", "consumo_semana", "consumo_meses", "en_que_se_va", "nota",
                       "plan", "plan_nino", "simulador", "recibo", "reactiva", "pagos", "informe"]


class LlevarEpm(_Entrada):
    vista: VistaEpm
    hogar: str | None = Field(default=None, pattern=r"^H\d{2}$", description="Solo para la vista ficha")
    motivo: str = Field(max_length=120, description="Qué va a ver allí, en una frase corta")


class LlevarCliente(_Entrada):
    vista: VistaCliente
    motivo: str = Field(max_length=120, description="Qué va a ver allí, en una frase corta")


class LeerDocumento(_Entrada):
    nombre: Literal["resumen", "decisiones", "calidad_datos", "fichas_clientes"]


COMUNES = {
    "consultar_datos": (ConsultarDatos, "Consulta las tablas con SQL. Úsala antes de afirmar cualquier cifra."),
    "mostrar_grafica": (MostrarGrafica, "Dibuja en el chat una gráfica con los datos de una consulta."),
    "mostrar_ilustracion": (MostrarIlustracion, "Muestra una ilustración de la app: casa, barrio o ícono de pista."),
    "crear_informe": (CrearInforme, "Arma un informe descargable (PDF o Excel) con secciones y tablas."),
}
LLEVAR = "Ofrece un botón «Llévame allá» que abre la pantalla de la app donde se ve la respuesta y la resalta."
POR_ROL = {
    "epm": COMUNES | {
        "riesgo_mora": (RiesgoMora, "Modelo ML de mora de un hogar: probabilidad, explicación y «¿qué pasa si?»."),
        "simular_nino": (SimularNino, "El Niño en los 22 hogares: kWh y pesos ahorrados, dónde se ahorra, punta y casas en apuros."),
        "leer_documento": (LeerDocumento, "Lee un documento del análisis: método, límites, calidad de datos o fichas."),
        "llevar_a_vista": (LlevarEpm, LLEVAR),
    },
    "cliente": COMUNES | {
        "simular_mi_plan": (SimularMiPlan, "Simula el ahorro del hogar del cliente si cumple parte de su plan."),
        "llevar_a_vista": (LlevarCliente, LLEVAR),
    },
}


class Caja:
    def __init__(self, fuentes: Fuentes, rol: str, outputs_dir: Path, hogar: str | None = None):
        if rol == "cliente" and not hogar:
            raise ValueError("El rol cliente necesita su hogar.")
        self.fuentes, self.rol, self.outputs_dir = fuentes, rol, outputs_dir
        self.hogar = hogar if rol == "cliente" else None
        self.base = Base(fuentes.tablas if rol == "epm" else tablas_cliente(fuentes, hogar))
        self.herramientas = POR_ROL[rol]

    def definiciones(self) -> list[dict]:
        return [{"name": n, "description": d, "input_schema": m.model_json_schema(), "eager_input_streaming": True}
                for n, (m, d) in self.herramientas.items()]

    def ejecutar(self, nombre: str, entrada: object) -> tuple[str, list[dict], bool]:
        if nombre not in self.herramientas:
            return f"La herramienta {nombre} no existe para este rol.", [], True
        try:
            datos = self.herramientas[nombre][0].model_validate(entrada)
            resultado, bloques = getattr(self, f"_{nombre}")(datos)
        except (ValidationError, ConsultaInvalida, ValueError, KeyError) as e:
            return f"Error: {e}", [], True
        return json.dumps(resultado, ensure_ascii=False, default=str), bloques, False

    def _consultar_datos(self, e: ConsultarDatos):
        # Pocas filas para el modelo: cada fila son tokens que se leen en cada vuelta.
        return self.base.consultar(e.sql, limite=60), [{"tipo": "fuente", "texto": e.fuente}]

    def _mostrar_grafica(self, e: MostrarGrafica):
        r = self.base.consultar(e.sql, limite=500)
        faltan = [c for c in [e.x, *e.y] if c not in r["columnas"]]
        if faltan:
            raise ValueError(f"La consulta no devuelve las columnas {faltan}. Devuelve {r['columnas']}.")
        if e.tipo == "calor" and len(e.y) != 2:
            raise ValueError("En una gráfica de calor, y son dos columnas: [filas, valor].")
        if e.tipo in ("barras", "lineas", "dispersion") and not e.y:
            raise ValueError("Falta indicar al menos una columna en y.")
        if not r["filas"]:
            raise ValueError("La consulta no devolvió filas: no hay nada que dibujar.")
        bloque = {"tipo": "grafica", "grafica": e.tipo, **e.model_dump(exclude={"sql", "tipo"}),
                  "columnas": r["columnas"], "filas": r["filas"]}
        resumen = {"mostrada": True, "recortado": r["recortado"], "columnas": r["columnas"],
                   "primeras_filas": r["filas"][:15]}
        return resumen, [bloque]

    def _mostrar_ilustracion(self, e: MostrarIlustracion):
        if self.rol == "cliente" and e.nombre == "barrio":
            raise ValueError("El cliente solo puede ver su casa y sus pistas.")
        hogar = self.hogar if self.rol == "cliente" else e.hogar
        return {"mostrada": True}, [{"tipo": "ilustracion", "nombre": e.nombre, "pie": e.pie, "hogar": hogar}]

    def _seccion(self, s: Seccion) -> dict:
        tabla = self.base.consultar(s.sql, limite=1000) if s.sql else None
        if s.grafica:
            columnas = tabla["columnas"] if tabla else []
            faltan = [c for c in [s.grafica.x, *s.grafica.y] if c not in columnas]
            if faltan:
                raise ValueError(f"La sección «{s.titulo}» no tiene las columnas {faltan} para su gráfica.")
        return {"titulo": s.titulo, "texto": s.texto, "tabla": tabla,
                "grafica": s.grafica.model_dump() if s.grafica else None}

    def _crear_informe(self, e: CrearInforme):
        secciones = [self._seccion(s) for s in e.secciones]
        bloque = {"tipo": "informe", "titulo": e.titulo, "formatos": e.formatos, "secciones": secciones}
        filas = [len(s["tabla"]["filas"]) if s["tabla"] else 0 for s in secciones]
        return {"creado": True, "filas_por_seccion": filas}, [bloque]

    def _riesgo_mora(self, e: RiesgoMora):
        r = modelos.riesgo_mora(self.fuentes, e.hogar, e.cambios)
        return r, [{"tipo": "fuente", "texto": f"modelo de mora · factura {r['factura']}"}]

    def _simular_nino(self, e: SimularNino):
        r = modelos.simular_nino(self.fuentes, **e.model_dump())
        return r, [{"tipo": "fuente", "texto": "simulación de El Niño · escenario medio del notebook"}]

    def _simular_mi_plan(self, e: SimularMiPlan):
        r = modelos.simular_mi_plan(self.fuentes, self.hogar, **e.model_dump())
        return r, [{"tipo": "fuente", "texto": "plan ante El Niño de tu hogar"}]

    def _llevar_a_vista(self, e: LlevarEpm | LlevarCliente):
        hogar = getattr(e, "hogar", None)
        if e.vista == "ficha" and not hogar:
            raise ValueError("La vista ficha necesita el código del hogar (H01 a H22).")
        bloque = {"tipo": "vista", "vista": e.vista, "hogar": hogar if e.vista == "ficha" else None,
                  "motivo": e.motivo}
        return {"boton_mostrado": True}, [bloque]

    def _leer_documento(self, e: LeerDocumento):
        ruta = self.outputs_dir / f"{e.nombre}.md"
        if not ruta.exists():
            raise ValueError(f"No existe {ruta.name}.")
        return {"texto": ruta.read_text(encoding="utf-8-sig")}, [{"tipo": "fuente", "texto": f"documento {e.nombre}"}]
