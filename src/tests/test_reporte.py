from datetime import datetime, timedelta, timezone

import pytest
from PIL import Image

from src.services.report_service import generate_report_pdf, nombre_del_dia, numero, resumen_por_dia

CLAVES = ("temperatura", "humedad", "viento", "lluvia", "cape", "lifted_index", "inhibicion", "isoterma_0", "cortante")
AHORA = datetime(2026, 12, 30, 22, 5, tzinfo=timezone.utc)


def _horas(cantidad=48):
    inicio = datetime(2026, 12, 30, 19)
    return [{"hora": f"{inicio + timedelta(hours=i):%Y-%m-%dT%H:%M}", **{k: float(i) for k in CLAVES}} for i in range(cantidad)]


@pytest.mark.parametrize("valor, decimales, texto", [
    (4820, 0, "4.820"), (-0.04, 1, "0,0"), (-3.25, 1, "-3,2"), (None, 0, "-"), (1234.5, 1, "1.234,5"), (0, 0, "0"), (-10, 0, "-10"),
])
def test_numeros_en_espanol(valor, decimales, texto):
    assert numero(valor, decimales) == texto


def test_resumen_separa_los_dias_y_tolera_faltantes():
    horas = _horas(6)
    horas[5]["cape"] = None
    hoy, manana = resumen_por_dia(horas)
    assert (hoy["dia"], hoy["desde"], hoy["hasta"]) == ("miércoles 30/12", "19", "23")
    assert (hoy["minima"], hoy["maxima"], hoy["lluvia"]) == (0, 4, 10)
    assert manana["cape"] is None
    assert nombre_del_dia("2027-01-01") == "viernes 1/1"


@pytest.mark.parametrize("con_imagen", [True, False])
def test_genera_dos_paginas(tmp_path, con_imagen):
    ruta = None
    if con_imagen:
        ruta = tmp_path / "goes.png"
        Image.new("RGB", (435, 500)).save(ruta)
    pdf = generate_report_pdf(-32.89, -68.84, _horas(30), ruta, "2026-12-30T21:50:00Z" if con_imagen else None, AHORA)
    assert pdf.startswith(b"%PDF")
    assert pdf.count(b"/Type /Page\n") == 2


def test_sin_pronostico_no_hay_reporte(client, crear_cuenta, monkeypatch):
    def falla(*a):
        raise RuntimeError("detalle interno")
    monkeypatch.setattr("src.app.variables_de_tormenta", falla)
    cuenta = crear_cuenta("meteorologo")
    token = client.post("/api/login", json={"email": cuenta.email, "password": "secreta123"}).json["access_token"]
    r = client.get("/api/meteorologist/generate-report?lat=-32.89&lon=-68.84", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 502
    assert "detalle interno" not in r.get_data(as_text=True)
