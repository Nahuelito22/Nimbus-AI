import pytest
from flask_jwt_extended import decode_token

from src.database import db

PANEL = "/api/meteorologist/storm-variables?lat=-32.89&lon=-68.84"


@pytest.fixture(autouse=True)
def sin_pronostico_real(monkeypatch):
    monkeypatch.setattr("src.app.variables_de_tormenta", lambda lat, lon: {"horas": []})


def _entrar(client, cuenta):
    r = client.post("/api/login", json={"email": cuenta.email, "password": "secreta123"})
    assert r.status_code == 200
    return r.json["access_token"]


def _pedir(client, token):
    return client.get(PANEL, headers={"Authorization": f"Bearer {token}"})


@pytest.mark.parametrize("role, horas", [
    ("user", 12), ("defensa_civil", 12), ("meteorologo", 12), ("cientifico_datos", 12),
    ("admin", 1), ("superadmin", 1),
])
def test_duracion_de_la_sesion(client, crear_cuenta, role, horas):
    datos = decode_token(_entrar(client, crear_cuenta(role)))
    assert datos["exp"] - datos["iat"] == horas * 3600


def test_suspender_corta_la_sesion_abierta(client, crear_cuenta):
    cuenta = crear_cuenta("meteorologo")
    token = _entrar(client, cuenta)
    assert _pedir(client, token).status_code == 200
    cuenta.is_suspended = True
    db.session.commit()
    r = _pedir(client, token)
    assert r.status_code == 401
    assert "Vuelve a iniciar sesión" in r.json["msg"]


def test_cambiar_el_rol_corta_la_sesion_abierta(client, crear_cuenta):
    cuenta = crear_cuenta("meteorologo")
    token = _entrar(client, cuenta)
    cuenta.role = "user"
    db.session.commit()
    assert _pedir(client, token).status_code == 401


def test_borrar_la_cuenta_corta_la_sesion_abierta(client, crear_cuenta):
    cuenta = crear_cuenta("meteorologo")
    token = _entrar(client, cuenta)
    db.session.delete(cuenta)
    db.session.commit()
    assert _pedir(client, token).status_code == 401
