from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app


def test_health(client: TestClient):
    assert client.get("/api/v1/health").json() == {"status": "ok"}


def test_listado_ordenado_y_paginado_con_limite_maximo(client: TestClient):
    r = client.get("/api/v1/hogares", params={"limit": 50}).json()
    assert r["total"] == 2 and r["limit"] == 1                       # max_page_size = 1 en la fixture
    assert [h["id_service"] for h in r["items"]] == ["H01"]
    r2 = client.get("/api/v1/hogares", params={"offset": 1}).json()
    assert [h["id_service"] for h in r2["items"]] == ["H02"]


def test_filtro_por_banda(client: TestClient):
    r = client.get("/api/v1/hogares", params={"banda": "medio"}).json()
    assert r["total"] == 1 and r["items"][0]["id_service"] == "H02"


def test_banda_invalida_da_error_uniforme(client: TestClient):
    r = client.get("/api/v1/hogares", params={"banda": "x"})
    assert r.status_code == 422 and r.json()["error"]["code"] == "validation_error"


def test_detalle_completo(client: TestClient):
    h = client.get("/api/v1/hogares/H01").json()
    assert h["subindices"]["permanente"] is None and h["autogeneracion"] is True
    assert [r["codigo"] for r in h["recomendaciones"]] == ["EFICIENCIA", "PREPAGO"]
    assert h["plan_nino"]["ahorro_pesos_mes"] == 8706 and h["plan_nino"]["alza_con_plan_pesos_mes"] == -882
    assert [r["escenario"] for r in h["riesgo_alza"]] == ["bajo", "alto"]


def test_detalle_sin_receta_ni_plan(client: TestClient):
    h = client.get("/api/v1/hogares/H02").json()
    assert h["recomendaciones"] == [] and h["plan_nino"] is None


def test_hogar_inexistente_404(client: TestClient):
    r = client.get("/api/v1/hogares/H99")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"


def test_impacto(client: TestClient):
    e = client.get("/api/v1/impacto").json()
    assert e[0]["escenario"] == "medio" and e[0]["hogares_mover"] == 7


def test_sin_outputs_responde_503(tmp_path):
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(outputs_dir=tmp_path / "no_existe")
    r = TestClient(app).get("/api/v1/hogares")
    assert r.status_code == 503 and r.json()["error"]["code"] == "data_unavailable"


def test_solo_lectura():
    rutas = {(m, r.path) for r in create_app().routes for m in getattr(r, "methods", set())}
    assert all(m in {"GET", "HEAD"} for m, _ in rutas if _.startswith("/api"))
