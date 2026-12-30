import matplotlib.pyplot as plt

from src.services import goes_service as goes

CLAVE = "ABI-L2-CMIPF/2026/364/18/OR_ABI-L2-CMIPF-M6C13_G19_s20263641840207_e20263641849527_c20263641850001.nc"


def test_hora_de_la_imagen_segun_el_archivo_de_noaa():
    assert goes.scan_time_from_key(CLAVE) == "2026-12-30T18:40:00Z"
    assert goes.scan_time_from_key("sin-hora.nc") == ""


def test_la_hora_queda_guardada_en_la_imagen(tmp_path):
    con_hora, sin_hora = tmp_path / "a.png", tmp_path / "b.png"
    fig = plt.figure(figsize=(1, 1))
    plt.savefig(con_hora, metadata={"ScanTime": goes.scan_time_from_key(CLAVE)})
    plt.savefig(sin_hora)
    plt.close(fig)
    assert goes.read_scan_time(con_hora) == "2026-12-30T18:40:00Z"
    assert goes.read_scan_time(sin_hora) is None
    sin_hora.write_bytes(b"esto no es una imagen")
    assert goes.read_scan_time(sin_hora) is None
