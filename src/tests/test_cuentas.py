import re

import pytest

from src import config
from src.api import cuentas_api
from src.database import db
from src.services import intentos

NUEVA = "otra-clave-larga"


@pytest.fixture
def correos(monkeypatch):
    """Junta los enlaces en vez de enviarlos, y corre el envío en el mismo hilo."""
    enviados = []
    monkeypatch.setattr(cuentas_api, "send_password_reset_email", lambda email, enlace, minutos: enviados.append((email, enlace)))

    class Hilo:
        def __init__(self, target, args, daemon):
            self.start = lambda: target(*args)

    monkeypatch.setattr(cuentas_api.threading, "Thread", Hilo)
    return enviados


def _entrar(client, email, password):
    return client.post("/api/login", json={"email": email, "password": password})


def _pedir_enlace(client, email):
    return client.post("/api/auth/forgot-password", json={"email": email})


def _cambiar(client, token, password=NUEVA):
    return client.post("/api/auth/reset-password", json={"token": token, "password": password})


def test_recuperar_la_contrasena(client, crear_cuenta, correos):
    cuenta = crear_cuenta("user")
    sesion = _entrar(client, cuenta.email, "secreta123").json["access_token"]
    assert _pedir_enlace(client, cuenta.email).status_code == 200
    email, enlace = correos[0]
    assert email == cuenta.email
    token = re.fullmatch(r"https://nimbusai\.com\.ar/restablecer#(.+)", enlace).group(1)

    assert _cambiar(client, token).status_code == 200
    assert _entrar(client, cuenta.email, "secreta123").status_code == 401
    assert _entrar(client, cuenta.email, NUEVA).status_code == 200
    # El enlace sirve una vez, y la sesión que estaba abierta se corta
    assert _cambiar(client, token, "tercera-clave").status_code == 400
    r = client.get("/api/meteorologist/storm-variables", headers={"Authorization": f"Bearer {sesion}"})
    assert r.status_code == 401


def test_no_revela_si_el_correo_tiene_cuenta(client, crear_cuenta, correos):
    cuenta = crear_cuenta("user")
    con, sin = _pedir_enlace(client, cuenta.email), _pedir_enlace(client, "nadie@example.com")
    assert (con.status_code, con.json) == (sin.status_code, sin.json)
    assert len(correos) == 1


def test_enlace_vencido_o_alterado(client, crear_cuenta, correos, monkeypatch):
    cuenta = crear_cuenta("user")
    _pedir_enlace(client, cuenta.email)
    token = correos[0][1].split("#")[1]
    assert _cambiar(client, token[:-2] + "xx").status_code == 400
    assert _cambiar(client, "").status_code == 400
    monkeypatch.setattr(cuentas_api, "MINUTOS_ENLACE", -1)
    assert _cambiar(client, token).status_code == 400
    assert _entrar(client, cuenta.email, "secreta123").status_code == 200


def test_una_cuenta_suspendida_no_recupera_el_acceso(client, crear_cuenta, correos):
    cuenta = crear_cuenta("user")
    _pedir_enlace(client, cuenta.email)
    cuenta.is_suspended = True
    db.session.commit()
    assert _cambiar(client, correos[0][1].split("#")[1]).status_code == 400
    _pedir_enlace(client, cuenta.email)
    assert len(correos) == 1


def test_contrasena_corta(client, crear_cuenta):
    assert _cambiar(client, "x", "corta").status_code == 400
    r = client.post("/api/register", json={"email": "corta@example.com", "password": "corta", "name": "Prueba"})
    assert r.status_code == 400 and "8 caracteres" in r.json["msg"]


def test_limite_de_intentos_de_ingreso(client, crear_cuenta, monkeypatch):
    cuenta = crear_cuenta("user")
    for _ in range(intentos.MAXIMOS["login"]):
        assert _entrar(client, cuenta.email, "incorrecta").status_code == 401
    assert _entrar(client, cuenta.email, "secreta123").status_code == 429
    ahora = intentos.time.monotonic()
    monkeypatch.setattr(intentos.time, "monotonic", lambda: ahora + intentos.VENTANA_SEGUNDOS + 1)
    assert _entrar(client, cuenta.email, "secreta123").status_code == 200


def test_limite_de_intentos_del_codigo(client, crear_cuenta):
    cuenta = crear_cuenta("user")
    cuenta.is_verified, cuenta.verification_code = False, "123456"
    db.session.commit()
    verificar = lambda codigo: client.post("/api/verify-email", json={"email": cuenta.email, "code": codigo})
    assert verificar("ñ").status_code == 400
    for _ in range(intentos.MAXIMOS["codigo"] - 1):
        assert verificar("000000").status_code == 400
    assert verificar("123456").status_code == 429


def test_con_contrasena_incorrecta_no_dice_el_estado_de_la_cuenta(client, crear_cuenta):
    cuenta = crear_cuenta("user")
    cuenta.is_verified = False
    db.session.commit()
    assert "error" not in _entrar(client, cuenta.email, "incorrecta").json
    assert _entrar(client, cuenta.email, "secreta123").json["error"] == "ACCOUNT_NOT_VERIFIED"


@pytest.mark.parametrize("valor", [None, "", *config.CLAVES_PUBLICAS])
def test_no_usa_claves_publicadas(monkeypatch, valor):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    if valor is not None:
        monkeypatch.setenv("JWT_SECRET_KEY", valor)
    clave = config.clave_secreta("JWT_SECRET_KEY")
    assert clave not in config.CLAVES_PUBLICAS and len(clave) == 64
    monkeypatch.setenv("JWT_SECRET_KEY", "propia")
    assert config.clave_secreta("JWT_SECRET_KEY") == "propia"
