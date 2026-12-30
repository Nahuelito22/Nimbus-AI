from unittest.mock import MagicMock, patch

import pytest
import requests
from flask_jwt_extended import create_access_token

from src.services import tormenta

RUTA = "/api/meteorologist/storm-variables"


@pytest.fixture(autouse=True)
def sin_cache():
    tormenta._cache.clear()


@pytest.fixture
def auth(crear_cuenta):
    cuenta = crear_cuenta("meteorologo")
    return {"Authorization": f"Bearer {create_access_token(identity=cuenta.email, additional_claims={'role': cuenta.role})}"}


def _respuesta():
    h = {k: [1.0, None] for k in tormenta.VARIABLES}
    h.update(time=["2026-12-30T12:00", "2026-12-30T13:00"], wind_speed_10m=[10, 10], wind_direction_10m=[90, 90],
             wind_speed_500hPa=[10, None], wind_direction_500hPa=[270, 270])
    return MagicMock(**{"json.return_value": {"hourly": h}})


def test_cortante_vectorial():
    assert tormenta.cortante(10, 90, 10, 90) == pytest.approx(0)
    assert tormenta.cortante(10, 90, 10, 270) == pytest.approx(20)
    assert tormenta.cortante(3, 0, 4, 90) == pytest.approx(5)


def test_devuelve_las_horas_y_usa_la_cache(client, auth):
    with patch("src.services.tormenta.requests.get", return_value=_respuesta()) as get:
        r = client.get(f"{RUTA}?lat=-32.89&lon=-68.84", headers=auth)
        client.get(f"{RUTA}?lat=-32.891&lon=-68.841", headers=auth)
    get.assert_called_once()
    assert r.status_code == 200
    assert [h["cortante"] for h in r.json["horas"]] == [20.0, None]


@pytest.mark.parametrize("consulta", ["", "?lat=x&lon=1", "?lat=-32.8", "?lat=120&lon=0", "?lat=nan&lon=0"])
def test_rechaza_coordenadas_invalidas(client, auth, consulta):
    assert client.get(RUTA + consulta, headers=auth).status_code == 400


def test_informa_si_el_pronostico_no_responde(client, auth):
    with patch("src.services.tormenta.requests.get", side_effect=requests.ConnectionError("detalle interno")):
        r = client.get(f"{RUTA}?lat=-32.89&lon=-68.84", headers=auth)
    assert r.status_code == 502
    assert "detalle interno" not in r.json["error"]


def test_pide_cuenta_profesional(client):
    assert client.get(f"{RUTA}?lat=-32.89&lon=-68.84").status_code == 401


def test_el_reporte_no_conserva_la_ubicacion(client, auth, tmp_path, monkeypatch):
    carpeta = tmp_path / "static" / "radar_images"
    carpeta.mkdir(parents=True)
    imagen = carpeta / "latest_product_band_13_x_marker_-32.89_-68.84.png"
    imagen.write_bytes(b"x")
    monkeypatch.setattr("src.app.__file__", str(tmp_path / "app.py"))
    monkeypatch.setattr("src.app.variables_de_tormenta", lambda *a: {"horas": []})
    monkeypatch.setattr("src.app.get_latest_goes_product", lambda **k: {"url": f"/x/{imagen.name}"})
    monkeypatch.setattr("src.app.generate_report_pdf", lambda lat, lon, horas, ruta, hora: b"pdf" if ruta == str(imagen) else b"")
    r = client.get("/api/meteorologist/generate-report?lat=-32.89&lon=-68.84", headers=auth)
    assert r.data == b"pdf"
    assert not imagen.exists()
