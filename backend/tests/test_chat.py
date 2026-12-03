"""Chat: límites por rol, consultas seguras, modelo y bucle con un cliente simulado (sin llamar a la API)."""
import json
from contextlib import contextmanager
from types import SimpleNamespace as NS

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.modules.chat.api.router import crear_cliente

AJUSTES = Settings(anthropic_api_key="123")
sin_datos = pytest.mark.skipif(not (AJUSTES.data_dir / "interim" / "consumos.parquet").exists(),
                               reason="Faltan los datos (data/ no se sube a git)")


@pytest.fixture(scope="module")
def fuentes():
    from app.modules.chat.infrastructure.datos import cargar

    return cargar(AJUSTES)


def caja(fuentes, rol, hogar=None):
    from app.modules.chat.application.herramientas import Caja

    return Caja(fuentes, rol, AJUSTES.outputs_dir, hogar)


def app_con(cliente=None, ajustes=AJUSTES):
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: ajustes
    if cliente is not None:
        app.dependency_overrides[crear_cliente] = lambda: cliente
    return TestClient(app)


def pregunta(**extra):
    return {"rol": "epm", "mensajes": [{"rol": "usuario", "texto": "hola"}], **extra}


def test_sin_clave_responde_503():
    r = app_con().post("/api/v1/chat", json=pregunta())
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "chat_not_configured"


def test_cliente_sin_hogar_es_invalido():
    assert app_con().post("/api/v1/chat", json=pregunta(rol="cliente")).status_code == 422


@sin_datos
def test_cliente_solo_ve_su_hogar_y_nada_de_mora(fuentes):
    c = caja(fuentes, "cliente", "H11")
    esquema = c.base.esquema().lower()
    assert "mora" not in esquema and "sub_pago" not in esquema and "id_account" not in esquema
    for tabla in ["hogares", "consumos", "facturas", "pistas", "receta"]:
        ids = {f[0] for f in c.base.consultar(f"SELECT DISTINCT id_service FROM {tabla}")["filas"]}
        assert ids <= {"H11"}, tabla
    texto = json.dumps([c.base.consultar(f"SELECT * FROM {t}", limite=1000)
                        for t in ["conceptos", "receta", "portafolio", "pistas"]], ensure_ascii=False)
    assert "PREPAGO" not in texto and "Intereses mora" not in texto
    assert "riesgo_mora" not in [d["name"] for d in c.definiciones()]
    assert c.ejecutar("riesgo_mora", {"hogar": "H02"})[2] is True
    assert c.ejecutar("mostrar_ilustracion", {"nombre": "barrio", "pie": "x"})[2] is True


@sin_datos
@pytest.mark.parametrize("sql", [
    "DELETE FROM hogares",
    "SELECT 1; SELECT 2",
    "COPY hogares TO 'x.csv'",
    "SELECT * FROM read_csv('data/raw/cuentas.csv')",
    "SET enable_external_access=true",
])
def test_consultas_peligrosas_se_rechazan(fuentes, sql):
    texto, bloques, fallo = caja(fuentes, "epm").ejecutar("consultar_datos", {"sql": sql, "fuente": "x"})
    assert fallo and not bloques and texto.startswith("Error")


@sin_datos
def test_modelo_reproduce_la_probabilidad_del_notebook(fuentes):
    from app.modules.chat.application.modelos import riesgo_mora

    for h in fuentes.tablas["hogares"].itertuples():
        prob = riesgo_mora(fuentes, h.id_service)["actual"]["probabilidad"]
        assert prob == pytest.approx(h.prob_mora_final, abs=6e-4)
    r = riesgo_mora(fuentes, "H02", {"n_vencidas_sin_pago": 5})
    assert r["hipotetico"]["probabilidad"] > r["actual"]["probabilidad"]


@sin_datos
def test_nino_coincide_con_el_notebook(fuentes):
    from app.modules.chat.application.modelos import simular_nino

    for e in fuentes.tablas["nino_resumen"].itertuples():
        r = simular_nino(fuentes, reduccion_base=e.reduccion_base, cumplimiento=1.0, alza=e.alza)
        assert r["ahorro_kwh_mes"] == pytest.approx(e.ahorro_kwh_mes, abs=0.1)
        assert r["mw_evitados_en_punta"] == pytest.approx(e.mw_punta_evitados, abs=1e-6)
        assert r["hogares_en_riesgo_sin_plan"] == e.hogares_en_riesgo_sin_plan
        assert r["hogares_en_riesgo_con_plan"] == e.hogares_en_riesgo_con_plan


@sin_datos
def test_chat_tiene_el_nilm_y_el_cliente_solo_el_suyo(fuentes):
    sql = "SELECT DISTINCT id_service FROM usos"
    assert len(caja(fuentes, "epm").base.consultar(sql)["filas"]) == 22
    cliente = caja(fuentes, "cliente", "H11")
    assert cliente.base.consultar(sql)["filas"] == [["H11"]]
    assert "nino_resumen" not in cliente.base.esquema() and "riesgo" not in cliente.base.esquema()


@sin_datos
def test_grafica_e_informe_llevan_datos_de_la_consulta(fuentes):
    c = caja(fuentes, "epm")
    sql = "SELECT id_service, ICE FROM hogares ORDER BY ICE DESC LIMIT 3"
    _, bloques, fallo = c.ejecutar("mostrar_grafica", {"tipo": "barras", "titulo": "ICE", "sql": sql,
                                                       "x": "id_service", "y": ["ICE"], "fuente": "tabla ICE"})
    assert not fallo and bloques[0]["grafica"] == "barras" and len(bloques[0]["filas"]) == 3
    _, bloques, fallo = c.ejecutar("crear_informe", {"titulo": "T", "secciones": [
        {"titulo": "S", "texto": "t", "sql": sql}]})
    assert not fallo and len(bloques[0]["secciones"][0]["tabla"]["filas"]) == 3
    assert c.ejecutar("mostrar_grafica", {"tipo": "barras"})[2] is True


class ClienteFalso:
    """Imita client.beta.messages.stream: primero pide una consulta y luego responde."""

    def __init__(self):
        self.llamadas = []
        self.beta = NS(messages=self)

    @contextmanager
    def stream(self, **kw):
        self.llamadas.append({**kw, "messages": list(kw["messages"])})
        if len(self.llamadas) == 1:
            uso = NS(type="tool_use", id="t1", name="consultar_datos",
                     input={"sql": "SELECT count(*) AS n FROM hogares", "fuente": "tabla ICE"})
            final, eventos = NS(stop_reason="tool_use", content=[uso]), []
        else:
            final = NS(stop_reason="end_turn", content=[NS(type="text", text="Son 22.")])
            eventos = [NS(type="text", text="Son 22.")]

        class Flujo:
            def __iter__(self):
                return iter(eventos)

            def get_final_message(self):
                return final

        yield Flujo()


@sin_datos
def test_bucle_ejecuta_la_herramienta_y_transmite():
    falso = ClienteFalso()
    r = app_con(falso).post("/api/v1/chat", json=pregunta())
    assert r.status_code == 200
    eventos = [json.loads(x.removeprefix("data: ")) for x in r.text.strip().split("\n\n")]
    assert [e["evento"] for e in eventos] == ["herramienta", "bloque", "texto", "fin"]
    resultado = falso.llamadas[1]["messages"][-1]["content"][0]
    assert resultado["is_error"] is False and json.loads(resultado["content"])["filas"] == [[22]]


@sin_datos
def test_hogar_inexistente_es_404():
    r = app_con(ClienteFalso()).post("/api/v1/chat", json=pregunta(rol="cliente", hogar="H99"))
    assert r.status_code == 404


def test_chat_conoce_los_ritmos(fuentes):
    from app.modules.chat.infrastructure.datos import tablas_cliente

    mio = tablas_cliente(fuentes, "H13")
    assert mio["hogares"]["perfil_ritmo"].tolist() == ["nocturno"]
    assert bool(mio["hogares"]["cambio_ritmo"].iloc[0])
    assert len(mio["ritmos_curvas"]) == 24
    assert pd.isna(tablas_cliente(fuentes, "H15")["hogares"]["ritmo_dia"].iloc[0])


def test_llevar_a_vista_da_un_boton_valido_por_rol(fuentes):
    epm = caja(fuentes, "epm")
    _, bloques, error = epm.ejecutar("llevar_a_vista", {"vista": "ficha", "hogar": "H05", "motivo": "su ficha"})
    assert not error and bloques == [{"tipo": "vista", "vista": "ficha", "hogar": "H05", "motivo": "su ficha"}]
    assert epm.ejecutar("llevar_a_vista", {"vista": "ficha", "motivo": "x"})[2]
    cli = caja(fuentes, "cliente", "H11")
    assert not cli.ejecutar("llevar_a_vista", {"vista": "reactiva", "motivo": "tu cobro"})[2]
    # El cliente no puede abrir pantallas de EPM
    assert cli.ejecutar("llevar_a_vista", {"vista": "prioridades", "motivo": "x"})[2]


def test_vistas_iguales_en_backend_y_frontend():
    """Las pantallas que acepta llevar_a_vista son las mismas que conoce el frontend (guia/vistas.ts)."""
    import re
    import typing
    from pathlib import Path

    from app.modules.chat.application.herramientas import VistaCliente, VistaEpm

    ts = (Path(__file__).parents[2] / "frontend/src/features/guia/vistas.ts").read_text(encoding="utf-8")

    def claves(nombre):
        bloque = ts.split(f"export const {nombre} = {{")[1].split("} satisfies")[0]
        return sorted(set(re.findall(r"^  ([a-z_]+):", bloque, re.M)))

    assert claves("VISTAS_EPM") == sorted(typing.get_args(VistaEpm))
    assert claves("VISTAS_CLIENTE") == sorted(typing.get_args(VistaCliente))


def test_si_termina_sin_texto_se_le_pide_la_respuesta():
    """Un turno que termina solo con herramientas no deja a la persona sin explicación."""
    from app.modules.chat.application.conversacion import conversar

    class Flujo:
        def __init__(self, eventos, final):
            self.eventos, self.final = eventos, final

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def __iter__(self):
            return iter(self.eventos)

        def get_final_message(self):
            return self.final

    turnos = iter([
        Flujo([], NS(stop_reason="end_turn", content=[])),
        Flujo([NS(type="text", text="Las alertas son avisos.")],
              NS(stop_reason="end_turn", content=[NS(type="text", text="Las alertas son avisos.")])),
    ])
    pedidos = []

    def stream(**kw):
        pedidos.append(list(kw["messages"]))
        return next(turnos)

    cliente = NS(beta=NS(messages=NS(stream=stream)))
    caja = NS(rol="epm", hogar=None, base=NS(esquema=lambda: ""), definiciones=lambda: [])
    eventos = list(conversar(cliente, caja, [{"role": "user", "content": "¿Qué son las alertas?"}], AJUSTES))
    assert [e["evento"] for e in eventos] == ["texto", "fin"]
    assert "Escribe ahora tu respuesta" in pedidos[1][-1]["content"]
