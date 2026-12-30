from datetime import datetime, timezone
import csv
import gzip
import os
from pathlib import Path

import pytest

from src.database import db
from src.models import IndiceRiesgo
from src.services import indice_riesgo as ir

LLUVIA = {"gran_mendoza": 2.5, "este": 0.1, "sur": 0.4, "malargue": 0.0}
VERANO = datetime(2027, 1, 10, 15, tzinfo=timezone.utc)


@pytest.fixture
def base(app, monkeypatch):
    """Base vacía en memoria, registro activado y descargas contadas."""
    pedidos = []
    monkeypatch.setenv("REGISTRAR_INDICE", "1")
    monkeypatch.setattr(ir, "leer_lluvia", lambda corrida: pedidos.append(corrida) or dict(LLUVIA))
    reiniciar()
    with app.app_context():
        assert db.engine.url.get_backend_name() == "sqlite"
        db.create_all()
        yield pedidos
        db.session.remove()
        db.drop_all()
    reiniciar()


def reiniciar():
    ir._memoria.clear()
    ir._hoy.clear()
    ir._ultimo_error.update(fecha=None, momento=0.0)


@pytest.mark.parametrize("mm,esperado", [(0, "bajo"), (0.1, "bajo"), (0.11, "medio"), (1.0, "medio"), (1.01, "alto")])
def test_cortes(mm, esperado):
    assert ir.nivel(mm) == esperado


def test_registra_una_sola_vez(base):
    r = ir.indice_para_manana(VERANO)
    assert (r["estado"], r["fecha_objetivo"], r["corrida_utc"]) == ("ok", "2027-01-11", "2027-01-10T00:00:00Z")
    assert {z["id"]: z["nivel"] for z in r["zonas"]} == {"gran_mendoza": "alto", "este": "bajo", "sur": "medio", "malargue": "bajo"}
    reiniciar()  # como si respondiera otro proceso
    assert ir.indice_para_manana(VERANO) == r
    assert r["registrado"] is True
    assert len(base) == 1 and IndiceRiesgo.query.count() == 4
    assert all(f.emitido_en for f in IndiceRiesgo.query)


def test_hoy_muestra_lo_que_se_habia_emitido(base, monkeypatch):
    emitido = ir.indice_para_manana(VERANO)
    assert emitido["hoy"] is None  # el primer día no hay nada registrado de ayer
    monkeypatch.setattr(ir, "leer_lluvia", lambda corrida: {z: 9.0 for z in LLUVIA})
    for _ in range(2):  # la segunda vez sale de la memoria
        r = ir.indice_para_manana(VERANO + ir.timedelta(days=1))
        assert r["hoy"] == {"fecha": "2027-01-11", "zonas": emitido["zonas"]}
        assert {z["nivel"] for z in r["zonas"]} == {"alto"}
    assert IndiceRiesgo.query.count() == 8


def test_hoy_tambien_el_ultimo_dia_de_la_temporada(base):
    ir.indice_para_manana(datetime(2027, 3, 30, 15, tzinfo=timezone.utc))
    r = ir.indice_para_manana(datetime(2027, 3, 31, 15, tzinfo=timezone.utc))
    assert r["estado"] == "fuera_de_temporada" and r["hoy"]["fecha"] == "2027-03-31"


def test_estado_del_registro_sin_niveles(base):
    assert ir.estado_del_registro(VERANO)["desde"] is None
    for dia in (0, 1, 3):  # el tercer día no se registró nada
        reiniciar()
        ir.indice_para_manana(VERANO + ir.timedelta(days=dia))
    r = ir.estado_del_registro(VERANO + ir.timedelta(days=4))
    assert r == {"manana_en_temporada": True, "manana_registrado": False, "desde": "2027-01-11", "dias": 4,
                 "registrados": 3, "faltantes": ["2027-01-13"]}
    assert ir.estado_del_registro(VERANO + ir.timedelta(days=3))["manana_registrado"] is True


def test_el_estado_del_registro_es_solo_para_administradores(client, base, crear_cuenta):
    assert client.get("/api/admin/registro-indice").status_code == 401
    for role, codigo in (("meteorologo", 403), ("admin", 200)):
        cuenta = crear_cuenta(role)
        token = client.post("/api/login", json={"email": cuenta.email, "password": "secreta123"}).json["access_token"]
        assert client.get("/api/admin/registro-indice", headers={"Authorization": f"Bearer {token}"}).status_code == codigo


def test_el_dia_se_cuenta_en_hora_de_mendoza(base):
    r = ir.indice_para_manana(datetime(2027, 1, 11, 2, 30, tzinfo=timezone.utc))  # 23:30 del día 10
    assert r["fecha_objetivo"] == "2027-01-11" and base == [datetime(2027, 1, 10)]


def test_si_otro_proceso_ya_registro_vale_lo_registrado(base):
    ir._registrar(datetime(2027, 1, 11).date(), datetime(2027, 1, 10), dict(LLUVIA))
    assert ir._registrar(datetime(2027, 1, 11).date(), datetime(2027, 1, 10), {z: 9.0 for z in LLUVIA}) == LLUVIA
    assert IndiceRiesgo.query.count() == 4


def test_sin_tabla_igual_responde(base):
    db.drop_all()
    r = ir.indice_para_manana(VERANO)
    assert r["estado"] == "ok" and r["registrado"] is False


def test_sin_pronostico_no_inventa_ni_insiste(base, monkeypatch):
    intentos = []

    def falla(corrida):
        intentos.append(corrida)
        raise OSError("404")
    ir.indice_para_manana(VERANO)  # hay un índice viejo en memoria
    monkeypatch.setattr(ir, "leer_lluvia", falla)
    otro_dia = datetime(2027, 1, 11, 15, tzinfo=timezone.utc)
    for _ in range(3):
        r = ir.indice_para_manana(otro_dia)
        assert r["estado"] == "sin_dato" and r["zonas"] == []
    assert len(intentos) == 1 and IndiceRiesgo.query.count() == 4


@pytest.mark.parametrize("ahora,estado", [
    (datetime(2027, 3, 30, 15, tzinfo=timezone.utc), "ok"),
    (datetime(2027, 3, 31, 15, tzinfo=timezone.utc), "fuera_de_temporada"),
    (datetime(2027, 10, 31, 15, tzinfo=timezone.utc), "ok"),
])
def test_temporada_segun_el_dia_pronosticado(base, ahora, estado):
    assert ir.indice_para_manana(ahora)["estado"] == estado


def test_en_local_no_registra(base, monkeypatch):
    monkeypatch.delenv("REGISTRAR_INDICE")
    monkeypatch.delenv("SPACE_ID", raising=False)
    assert ir.indice_para_manana(VERANO)["estado"] == "ok"
    assert IndiceRiesgo.query.count() == 0


def test_ruta_publica(client, base):
    r = client.get("/api/indice-riesgo")
    assert r.status_code == 200 and r.json["experimental"] is True


@pytest.mark.skipif(not os.getenv("NIMBUS_TEST_RED"), reason="descarga de NOAA: activar con NIMBUS_TEST_RED=1")
@pytest.mark.parametrize("dia", ["2025-01-01", "2025-02-14", "2026-01-20", "2026-03-10"])
def test_coincide_con_los_datos_de_la_evaluacion(dia):
    estaciones = dict(zip(ir.ZONAS, ["MENDOZA AERO, AR", "SAN MARTIN, AR", "SAN RAFAEL, AR", "MALARGUE, AR"]))
    ruta = Path(__file__).resolve().parents[2] / "data/processed/gefs_operativo_2025_2026.csv.gz"
    with gzip.open(ruta, "rt", encoding="utf8") as f:
        guardado = {x["station_name"]: float(x["lluvia_36"]) + float(x["lluvia_42"]) for x in csv.DictReader(f) if x["date"] == dia}
    leido = ir.leer_lluvia(datetime.fromisoformat(dia) - ir.timedelta(days=1))
    assert leido == pytest.approx({z: guardado[e] for z, e in estaciones.items()}, abs=0.006)
