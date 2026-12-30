import os

from src import app as modulo

RUTA = "/api/disk-usage"


def _entrar(client, cuenta):
    r = client.post("/api/login", json={"email": cuenta.email, "password": "secreta123"})
    return {"Authorization": f"Bearer {r.json['access_token']}"}


def test_uso_de_disco_solo_para_administradores(client, crear_cuenta):
    assert client.get(RUTA).status_code == 401
    assert client.get(RUTA, headers=_entrar(client, crear_cuenta("user"))).status_code == 403


def test_uso_de_disco_informa_las_fechas(client, crear_cuenta, monkeypatch, tmp_path):
    imagenes = tmp_path / "static" / "radar_images"
    imagenes.mkdir(parents=True)
    for nombre, hora in (("vieja.png", 1_000_000_000), ("nueva.png", 1_700_000_000)):
        (imagenes / nombre).write_bytes(b"x")
        os.utime(imagenes / nombre, (hora, hora))
    monkeypatch.setattr(modulo, "__file__", str(tmp_path / "app.py"))

    datos = client.get(RUTA, headers=_entrar(client, crear_cuenta("superadmin"))).get_json()

    assert datos["file_count"] == 2
    assert datos["oldest_file"] == {"name": "vieja.png", "date": "2001-09-09T01:46:40+00:00"}
    assert datos["newest_file"]["name"] == "nueva.png"
