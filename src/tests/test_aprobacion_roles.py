import pytest
from flask_jwt_extended import decode_token

PANEL = "/api/meteorologist/storm-variables?lat=-32.89&lon=-68.84"


@pytest.fixture(autouse=True)
def sin_pronostico_real(monkeypatch):
    monkeypatch.setattr("src.app.variables_de_tormenta", lambda lat, lon: {"horas": []})


def _entrar(client, cuenta):
    r = client.post("/api/login", json={"email": cuenta.email, "password": "secreta123"})
    assert r.status_code == 200
    return r.json["access_token"]


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.parametrize("role", ["defensa_civil", "meteorologo", "cientifico_datos"])
def test_sin_aprobar_funciona_como_usuario_comun(client, crear_cuenta, role):
    token = _entrar(client, crear_cuenta(role, role_status="pending"))
    datos = decode_token(token)
    assert (datos["role"], datos["requested_role"]) == ("user", role)
    assert client.get(PANEL, headers=_auth(token)).status_code == 403


def test_aprobar_da_acceso_al_volver_a_entrar(client, crear_cuenta):
    admin = _entrar(client, crear_cuenta("admin", role_status="pending"))
    cuenta = crear_cuenta("meteorologo", role_status="pending")
    vieja = _entrar(client, cuenta)
    assert client.post(f"/api/admin/approve/{cuenta.id}", headers=_auth(admin)).status_code == 200
    assert client.get(PANEL, headers=_auth(vieja)).status_code == 403  # sigue abierta, sin permisos nuevos
    nueva = _entrar(client, cuenta)
    assert "requested_role" not in decode_token(nueva)
    assert client.get(PANEL, headers=_auth(nueva)).status_code == 200


def test_rechazar_corta_el_acceso(client, crear_cuenta):
    admin = _entrar(client, crear_cuenta("admin"))
    cuenta = crear_cuenta("meteorologo")
    token = _entrar(client, cuenta)
    assert client.post(f"/api/admin/reject/{cuenta.id}", headers=_auth(admin)).status_code == 200
    assert client.get(PANEL, headers=_auth(token)).status_code == 401
    assert "requested_role" not in decode_token(_entrar(client, cuenta))


def test_el_rol_que_asigna_un_admin_queda_aprobado(client, crear_cuenta):
    admin = _entrar(client, crear_cuenta("admin"))
    cuenta = crear_cuenta("user", role_status="pending")
    r = client.put(f"/api/admin/role/{cuenta.id}", json={"role": "meteorologo"}, headers=_auth(admin))
    assert r.status_code == 200
    assert decode_token(_entrar(client, cuenta))["role"] == "meteorologo"


def test_un_admin_no_puede_modificar_al_superadmin(client, crear_cuenta):
    admin = _entrar(client, crear_cuenta("admin"))
    jefe = crear_cuenta("superadmin")
    client.put(f"/api/admin/role/{jefe.id}", json={"role": "user"}, headers=_auth(admin))
    client.post(f"/api/admin/suspend/{jefe.id}", headers=_auth(admin))
    assert (jefe.role, jefe.is_suspended) == ("superadmin", False)


@pytest.mark.parametrize("role, codigo, final", [("admin", 403, "user"), ("superadmin", 200, "admin")])
def test_solo_un_superadmin_nombra_administradores(client, crear_cuenta, role, codigo, final):
    jefe, cuenta = crear_cuenta(role, email="jefe@example.com"), crear_cuenta("user")
    r = client.put(f"/api/admin/role/{cuenta.id}", json={"role": "admin"}, headers=_auth(_entrar(client, jefe)))
    assert (r.status_code, cuenta.role) == (codigo, final)
