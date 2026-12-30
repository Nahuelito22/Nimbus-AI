"""Descarga pronósticos del día anterior (reforecast GEFSv12) para fechas de noviembre a marzo.

Sigue docs/investigacion/protocolo-pronostico-dia-anterior.md: todas las fechas con granizo
más una muestra al azar. Pide solo los mensajes GRIB necesarios (~15 MB por fecha, ~9 GB en
total) y guarda los valores de las estaciones en data/raw/gefs_cache/, así que puede retomarse.

    .venv-era5/Scripts/python tools/descargar_gefs.py [máximo de fechas]
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import json
import os
import sys
import time
import urllib.request

import numpy as np
import pandas as pd
from rasterio.io import MemoryFile

RAIZ = Path(__file__).resolve().parents[1]
CACHE = RAIZ / "data/raw/gefs_cache"
SALIDA = RAIZ / "data/processed/gefs_dia_anterior.csv.gz"
BASE = "https://noaa-gefs-retrospective.s3.amazonaws.com/GEFSv12/reforecast"
CONTROLES = [(2000, 2011, 300), (2012, 2014, 100), (2015, 2017, 100), (2018, 2019, 100)]
ESTACIONES = {  # mismas coordenadas que el notebook 04
    "MENDOZA AERO, AR": (-32.83, -68.78),
    "SAN MARTIN, AR": (-33.08, -68.48),
    "MENDOZA OBSERVATORIO, AR": (-32.90, -68.87),
    "MALARGUE, AR": (-35.48, -69.58),
    "SAN RAFAEL, AR": (-34.58, -68.33),
}
# archivo: {nivel en el índice: nombre de salida}
INSTANTANEAS = {
    "cape_sfc": {"surface": "cape"},
    "pwat_eatm": {"entire atmosphere (considered as a single layer)": "tcwv"},
    "spfh_2m": {"2 m above ground": "q2m"},
    "ugrd_hgt": {"10 m above ground": "u10"},
    "vgrd_hgt": {"10 m above ground": "v10"},
    "tmp_pres": {"850 mb": "t850"},
    "tmp_pres_abv700mb": {"700 mb": "t700", "600 mb": "t600", "500 mb": "t500"},
    "hgt_pres": {"850 mb": "z850"},
    "hgt_pres_abv700mb": {"700 mb": "z700", "600 mb": "z600", "500 mb": "z500"},
    "spfh_pres": {"850 mb": "q850"},
    "spfh_pres_abv700mb": {"700 mb": "q700"},
    "ugrd_pres_abv700mb": {"500 mb": "u500"},
    "vgrd_pres_abv700mb": {"500 mb": "v500"},
}
ACUMULADAS = {"acpcp_sfc": "lluvia_convectiva", "apcp_sfc": "lluvia"}


def elegir_fechas():
    d = pd.read_csv(RAIZ / "data/processed/dataset_final_corregido.csv.gz", parse_dates=["date"], low_memory=False)
    positivas = set(d.loc[(d["granizo"] == 1) & (d["etiqueta_dudosa"] == 0), "date"])
    # El reforecast empieza el 01/01/2000: el primer día con pronóstico es el 02/01
    dias = pd.date_range("2000-01-02", "2019-12-31")
    dias = dias[dias.month.isin([11, 12, 1, 2, 3])]
    rng = np.random.default_rng(42)
    filas = [(x, 1, 1.0) for x in dias if x in positivas]
    for a, b, n in CONTROLES:
        libres = [x for x in dias if a <= x.year <= b and x not in positivas]
        filas += [(libres[i], 0, len(libres) / n) for i in rng.choice(len(libres), n, replace=False)]
    return pd.DataFrame(filas, columns=["date", "fecha_con_granizo", "peso"]).sort_values("date").reset_index(drop=True)


def pedir(url, rango=None):
    for intento in range(5):
        try:
            r = urllib.request.Request(url, headers={"Range": f"bytes={rango[0]}-{rango[1]}"} if rango else {})
            with urllib.request.urlopen(r, timeout=60) as f:
                return f.read()
        except Exception:
            if intento == 4:
                raise
            time.sleep(2 ** intento)


def mensajes(corrida, archivo):
    """[(nombre, url, rango)] de los mensajes que hacen falta de un archivo."""
    url = f"{BASE}/{corrida:%Y}/{corrida:%Y%m%d}00/c00/Days%3A1-10/{archivo}_{corrida:%Y%m%d}00_c00.grib2"
    lineas = [x.split(":") for x in pedir(url + ".idx").decode().splitlines()]
    if archivo in ACUMULADAS:
        busca = {("surface", f"{a}-{a + 6} hour acc fcst"): f"{ACUMULADAS[archivo]}_{a}" for a in (36, 42)}
    else:
        busca = {(n, f"{h} hour fcst"): f"{v}_{h}" for n, v in INSTANTANEAS[archivo].items() for h in (36, 45)}
    sal = []
    for i, x in enumerate(lineas):
        nombre = busca.pop((x[4], x[5]), None)
        if nombre:
            sal.append((nombre, url, (int(x[1]), int(lineas[i + 1][1]) - 1)))
    if busca:
        raise ValueError(f"Faltan mensajes en {url}: {list(busca)}")
    return sal


def leer(nombre, url, rango):
    with MemoryFile(pedir(url, rango), ext=".grib2") as m, m.open() as d:
        return nombre, [float(v[0]) for v in d.sample([(lo, la) for la, lo in ESTACIONES.values()])]


def descargar(fechas):
    CACHE.mkdir(parents=True, exist_ok=True)
    faltan = [d for d in fechas if not (CACHE / f"{d:%Y%m%d}.json").exists()]
    print(f"{len(fechas)} fechas, faltan {len(faltan)}", flush=True)
    t0 = time.time()
    with ThreadPoolExecutor(4) as dias, ThreadPoolExecutor(32) as red:
        def una(d):
            corrida = d - pd.Timedelta("1D")
            m = [x for g in red.map(lambda a: mensajes(corrida, a), [*INSTANTANEAS, *ACUMULADAS]) for x in g]
            r = dict(red.map(lambda x: leer(*x), m))
            tmp = CACHE / f"{d:%Y%m%d}.tmp"
            tmp.write_text(json.dumps(r))
            os.replace(tmp, CACHE / f"{d:%Y%m%d}.json")
        for k, f in enumerate(as_completed([dias.submit(una, d) for d in faltan]), 1):
            f.result()
            if k % 25 == 0 or k == len(faltan):
                print(f"{k}/{len(faltan)} en {time.time() - t0:.0f} s", flush=True)


def juntar(sel):
    partes = []
    for d in sel.itertuples():
        x = pd.DataFrame(json.loads((CACHE / f"{d.date:%Y%m%d}.json").read_text()))
        x.insert(0, "station_name", list(ESTACIONES))
        x.insert(0, "date", d.date)
        x["fecha_con_granizo"], x["peso"] = d.fecha_con_granizo, d.peso
        partes.append(x)
    s = pd.concat(partes, ignore_index=True)
    s.to_csv(SALIDA, index=False, float_format="%.6g", compression={"method": "gzip", "mtime": 0})
    print(f"{SALIDA.name}: {s.shape}, nulos {int(s.isna().sum().sum())}")


if __name__ == "__main__":
    sel = elegir_fechas()
    print(sel.groupby([sel["date"].dt.year.clip(2011), "fecha_con_granizo"]).size().to_string())
    if len(sys.argv) > 1:
        descargar(list(sel["date"][: int(sys.argv[1])]))
    else:
        descargar(list(sel["date"]))
        juntar(sel)
