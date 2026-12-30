from unittest.mock import patch

import pytest
from flask_jwt_extended import create_access_token


@pytest.mark.parametrize("ruta", ["/civil-defense/dashboard", "/api/civil-defense/dashboard"])
def test_no_emite_alertas_automaticas_ni_consulta_al_modelo(app, client, ruta):
    with app.app_context():
        token = create_access_token(identity="1", additional_claims={"role": "defensa_civil"})
    with patch("requests.post") as post, patch("requests.get") as get:
        r = client.get(ruta, headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json == {"risk_zones": [], "alerts": []}
    post.assert_not_called()
    get.assert_not_called()


def test_el_panel_sigue_pidiendo_cuenta(client):
    assert client.get("/api/civil-defense/dashboard").status_code == 401
