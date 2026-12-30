from unittest.mock import MagicMock, patch

import pytest
import requests
from sib_api_v3_sdk.rest import ApiException

from src.services import email_service


@pytest.fixture(autouse=True)
def configuracion(app, monkeypatch):
    monkeypatch.setitem(app.config, "BREVO_API_KEY", "clave-de-prueba")
    monkeypatch.setitem(app.config, "BREVO_DEFAULT_SENDER", "nimbus@example.com")
    email_service.olvidar_estado_del_correo()
    with app.app_context():
        yield
    email_service.olvidar_estado_del_correo()


def _enviar(efecto=None):
    with patch("src.services.email_service.sib_api_v3_sdk.TransactionalEmailsApi") as api:
        api.return_value.send_transac_email.side_effect = efecto
        return email_service.send_verification_email("user@example.com", "123456"), api


def test_envia_el_codigo():
    enviado, api = _enviar()
    correo = api.return_value.send_transac_email.call_args.args[0]
    assert enviado is True
    assert "123456" in correo.html_content
    assert correo.to[0].email == "user@example.com"


def test_informa_cuando_brevo_rechaza_el_envio():
    assert _enviar(ApiException(status=401))[0] is False


@pytest.mark.parametrize("codigo, esperado", [(200, True), (401, False), (403, None), (500, None)])
def test_estado_del_correo(client, codigo, esperado):
    with patch("src.services.email_service.requests.get", return_value=MagicMock(status_code=codigo)) as get:
        assert client.get("/api/health/correo").json == {"correo": esperado}
        client.get("/api/health/correo")
    get.assert_called_once()  # la segunda consulta sale de la caché


def test_estado_desconocido_si_no_hay_conexion(client):
    with patch("src.services.email_service.requests.get", side_effect=requests.ConnectionError):
        assert client.get("/api/health/correo").json == {"correo": None}


def test_sin_clave_el_correo_no_funciona(app, client, monkeypatch):
    monkeypatch.setitem(app.config, "BREVO_API_KEY", None)
    assert client.get("/api/health/correo").json == {"correo": False}


@pytest.mark.parametrize("enviado", [True, False])
def test_el_registro_dice_si_el_correo_salio(client, enviado):
    from src.database import db
    from src.models.user import User
    db.create_all()
    datos = {"email": f"registro-{enviado}@example.com", "password": "secreta123", "name": "Prueba"}
    try:
        with patch("src.app.send_verification_email", return_value=enviado):
            r = client.post("/api/register", json=datos)
            reenvio = client.post("/api/auth/resend-verification", json={"email": datos["email"]})
        assert r.status_code == 201
        assert r.json["correo_enviado"] is enviado
        assert ("Revisá tu correo" in r.json["msg"]) is enviado
        assert reenvio.status_code == (200 if enviado else 502)
    finally:
        User.query.filter_by(email=datos["email"]).delete()
        db.session.commit()
