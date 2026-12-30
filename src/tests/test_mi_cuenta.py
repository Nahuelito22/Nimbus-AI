import pytest

from src.models.user import User
from src.services import intentos

CLAVE = "secreta123"


@pytest.fixture
def entrar(client, crear_cuenta):
    def _entrar(role="user"):
        cuenta = crear_cuenta(role)
        r = client.post("/api/login", json={"email": cuenta.email, "password": CLAVE})
        return cuenta, {"Authorization": f"Bearer {r.json['access_token']}"}
    return _entrar


@pytest.mark.parametrize("metodo, ruta", [
    ("get", "/api/cuenta"), ("put", "/api/cuenta"), ("delete", "/api/cuenta"), ("post", "/api/cuenta/contrasena"),
])
def test_pide_sesion(client, metodo, ruta):
    assert getattr(client, metodo)(ruta, json={}).status_code == 401


def test_ver_y_cambiar_el_nombre(client, entrar):
    cuenta, sesion = entrar()
    datos = client.get("/api/cuenta", headers=sesion).json
    assert (datos["name"], datos["email"], datos["role"]) == ("Prueba", cuenta.email, "user")
    assert "password_hash" not in datos
    r = client.put("/api/cuenta", json={"name": "  Otro nombre "}, headers=sesion)
    assert r.status_code == 200 and r.json["access_token"]
    assert client.get("/api/cuenta", headers=sesion).json["name"] == "Otro nombre"


@pytest.mark.parametrize("nombre", ["", "   ", None, 5, "x" * 101])
def test_nombre_no_valido(client, entrar, nombre):
    _, sesion = entrar()
    assert client.put("/api/cuenta", json={"name": nombre}, headers=sesion).status_code == 400


def test_no_se_puede_cambiar_el_rol_ni_el_correo(client, entrar):
    cuenta, sesion = entrar()
    client.put("/api/cuenta", json={"name": "A", "role": "superadmin", "email": "x@example.com"}, headers=sesion)
    datos = client.get("/api/cuenta", headers=sesion).json
    assert (datos["role"], datos["email"]) == ("user", cuenta.email)


def test_cambiar_la_contrasena_deja_solo_esta_sesion(client, entrar):
    cuenta, vieja = entrar()
    r = client.post("/api/cuenta/contrasena", json={"password": CLAVE, "new_password": "clave-nueva"}, headers=vieja)
    assert r.status_code == 200
    assert client.get("/api/cuenta", headers=vieja).status_code == 401
    assert client.get("/api/cuenta", headers={"Authorization": f"Bearer {r.json['access_token']}"}).status_code == 200
    assert client.post("/api/login", json={"email": cuenta.email, "password": "clave-nueva"}).status_code == 200


def test_la_contrasena_actual_se_exige_y_tiene_limite(client, entrar):
    cuenta, sesion = entrar()
    cambiar = lambda actual, nueva="clave-nueva": client.post(
        "/api/cuenta/contrasena", json={"password": actual, "new_password": nueva}, headers=sesion).status_code
    assert cambiar(CLAVE, "corta") == 400
    for _ in range(intentos.MAXIMOS["login"]):
        assert cambiar("incorrecta") == 400
    assert cambiar(CLAVE) == 429
    assert client.delete("/api/cuenta", json={"password": CLAVE}, headers=sesion).status_code == 429
    assert User.query.filter_by(email=cuenta.email).count() == 1


def test_borrar_la_cuenta(client, entrar):
    cuenta, sesion = entrar("meteorologo")
    email = cuenta.email
    assert client.delete("/api/cuenta", json={"password": "incorrecta"}, headers=sesion).status_code == 400
    assert client.delete("/api/cuenta", json={}, headers=sesion).status_code == 400
    assert User.query.filter_by(email=email).count() == 1
    assert client.delete("/api/cuenta", json={"password": CLAVE}, headers=sesion).status_code == 200
    assert User.query.filter_by(email=email).count() == 0
    assert client.get("/api/cuenta", headers=sesion).status_code == 401


def test_el_superadmin_no_se_borra(client, entrar):
    cuenta, sesion = entrar("superadmin")
    assert client.delete("/api/cuenta", json={"password": CLAVE}, headers=sesion).status_code == 403
    assert User.query.filter_by(email=cuenta.email).count() == 1
