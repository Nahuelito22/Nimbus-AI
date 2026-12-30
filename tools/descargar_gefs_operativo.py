"""Descarga los pronósticos operativos de GEFS del día anterior para noviembre-marzo de 2025-2026.

Sigue docs/investigacion/protocolo-pronostico-2025-2026.md. Mismas columnas que
tools/descargar_gefs.py. Baja ~3 GB y guarda solo las estaciones en data/raw/gefs_cache/.

    .venv-era5/Scripts/python tools/descargar_gefs_operativo.py [máximo de fechas]
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
import sys
import time

import pandas as pd

from descargar_gefs import CACHE, ESTACIONES, RAIZ, leer, pedir

SALIDA = RAIZ / "data/processed/gefs_operativo_2025_2026.csv.gz"
BASE = "https://noaa-gefs-pds.s3.amazonaws.com"
FINO, A, B = "pgrb2sp25/gec00.t00z.pgrb2s.0p25", "pgrb2ap5/gec00.t00z.pgrb2a.0p50", "pgrb2bp5/gec00.t00z.pgrb2b.0p50"
COLUMNA = "entire atmosphere (considered as a single layer)"
INSTANTANEAS = {
    FINO: {("CAPE", "surface"): "cape", ("PWAT", COLUMNA): "tcwv", ("DPT", "2 m above ground"): "d2m", ("PRES", "surface"): "presion",
           ("UGRD", "10 m above ground"): "u10", ("VGRD", "10 m above ground"): "v10"},
    A: {**{(v, f"{p} mb"): f"{n}{p}" for v, n in (("TMP", "t"), ("HGT", "z")) for p in (850, 700, 500)},
        ("UGRD", "500 mb"): "u500", ("VGRD", "500 mb"): "v500"},
    B: {("TMP", "600 mb"): "t600", ("HGT", "600 mb"): "z600", ("SPFH", "850 mb"): "q850", ("SPFH", "700 mb"): "q700"},
}
ACUMULADAS = {FINO: ("APCP", "lluvia"), B: ("ACPCP", "lluvia_convectiva")}
PEDIDOS = [(a, h, {(v, n, f"{h} hour fcst"): f"{s}_{h}" for (v, n), s in d.items()}) for a, d in INSTANTANEAS.items() for h in (36, 45)]
PEDIDOS += [(a, h + 6, {(v, "surface", f"{h}-{h + 6} hour acc fcst"): f"{s}_{h}"}) for a, (v, s) in ACUMULADAS.items() for h in (36, 42)]


def mensajes(corrida, pedido):
    archivo, plazo, busca = pedido
    busca = dict(busca)
    url = f"{BASE}/gefs.{corrida:%Y%m%d}/00/atmos/{archivo}.f{plazo:03d}"
    lineas = [x.split(":") for x in pedir(url + ".idx").decode().splitlines()]
    sal = []
    for i, x in enumerate(lineas):
        nombre = busca.pop((x[3], x[4], x[5]), None)
        if nombre:
            fin = int(lineas[i + 1][1]) - 1 if i + 1 < len(lineas) else ""
            sal.append((nombre, url, (int(x[1]), fin)))
    if busca:
        raise ValueError(f"Faltan mensajes en {url}: {list(busca)}")
    return sal


def descargar(fechas):
    CACHE.mkdir(parents=True, exist_ok=True)
    faltan = [d for d in fechas if not (CACHE / f"op_{d:%Y%m%d}.json").exists()]
    print(f"{len(fechas)} fechas, faltan {len(faltan)}", flush=True)
    t0 = time.time()
    with ThreadPoolExecutor(4) as dias, ThreadPoolExecutor(32) as red:
        def una(d):
            m = [x for g in red.map(lambda p: mensajes(d - pd.Timedelta("1D"), p), PEDIDOS) for x in g]
            tmp = CACHE / f"op_{d:%Y%m%d}.tmp"
            tmp.write_text(json.dumps(dict(red.map(lambda x: leer(*x), m))))
            os.replace(tmp, CACHE / f"op_{d:%Y%m%d}.json")
        for k, f in enumerate(as_completed([dias.submit(una, d) for d in faltan]), 1):
            f.result()
            if k % 25 == 0 or k == len(faltan):
                print(f"{k}/{len(faltan)} en {time.time() - t0:.0f} s", flush=True)


def juntar(fechas):
    partes = []
    for d in fechas:
        x = pd.DataFrame(json.loads((CACHE / f"op_{d:%Y%m%d}.json").read_text()))
        x.insert(0, "station_name", list(ESTACIONES))
        x.insert(0, "date", d)
        partes.append(x)
    s = pd.concat(partes, ignore_index=True)
    for h in (36, 45):  # humedad específica a 2 m, la variable que trae el reforecast
        e = 6.112 * 2.718281828 ** (17.67 * s[f"d2m_{h}"] / (s[f"d2m_{h}"] + 243.5))
        s[f"q2m_{h}"] = 0.622 * e / (s[f"presion_{h}"] / 100 - 0.378 * e)
    s = s.drop(columns=[c for c in s if c.startswith(("d2m", "presion"))])
    s.to_csv(SALIDA, index=False, float_format="%.6g", compression={"method": "gzip", "mtime": 0})
    print(f"{SALIDA.name}: {s.shape}, nulos {int(s.isna().sum().sum())}")
    return s


def fechas_prueba():
    d = pd.date_range("2025-01-01", "2026-03-31")
    return list(d[d.month.isin([11, 12, 1, 2, 3])])


if __name__ == "__main__":
    f = fechas_prueba()
    if len(sys.argv) > 1:
        descargar(f[: int(sys.argv[1])])
    else:
        descargar(f)
        juntar(f)
