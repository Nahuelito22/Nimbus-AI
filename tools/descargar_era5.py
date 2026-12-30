"""Descarga variables de tormenta de ERA5 y las resume por día y estación.

Fuente: copia pública de ERA5 (Copernicus/ECMWF) mantenida por Earthmover en
s3://earthmover-icechunk-era5, sin cuenta. Guarda las series horarias en
data/raw/era5_cache/ (ignorado por git), así que si se corta puede retomarse.

    python -m venv .venv-era5
    .venv-era5/Scripts/python -m pip install -r requirements-era5.txt
    .venv-era5/Scripts/python tools/descargar_era5.py
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import os
import time

import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
CACHE = RAIZ / "data/raw/era5_cache"
SALIDA = RAIZ / "data/processed/era5_tormenta_diario.csv.gz"
ORIGEN = pd.Timestamp("1940-01-01")
INICIO = pd.Timestamp("2000-01-01")
BLOQUE_T, BLOQUE_XY, HILOS = 8736, 12, 24

ESTACIONES = {  # mismas coordenadas que el notebook 04
    "MENDOZA AERO, AR": (-32.83, -68.78),
    "SAN MARTIN, AR": (-33.08, -68.48),
    "MENDOZA OBSERVATORIO, AR": (-32.90, -68.87),
    "MALARGUE, AR": (-35.48, -69.58),
    "SAN RAFAEL, AR": (-34.58, -68.33),
}
SUPERFICIE = ["cape", "tcwv", "cp", "t2m", "d2m", "u10", "v10"]
ALTURA = [("t", 850), ("t", 700), ("t", 600), ("t", 500), ("z", 850), ("z", 700), ("z", 600), ("z", 500),
          ("q", 850), ("q", 700), ("u", 500), ("v", 500)]


def abrir():
    import icechunk
    import zarr
    almacen = icechunk.s3_storage(bucket="earthmover-icechunk-era5", prefix="icechunkV2",
                                  region="us-east-1", anonymous=True)
    grupo = zarr.open_group(icechunk.Repository.open(almacen).readonly_session("main").store, mode="r")
    return grupo["single/temporal"], grupo["pressure/temporal"]


def descargar():
    sup, alt = abrir()
    niveles = list(alt["pressure_level"][:])
    total = min(sup["cape"].shape[0], alt["t"].shape[0])
    ij = np.array([(round((90 - la) * 4), round((lo % 360) * 4)) for la, lo in ESTACIONES.values()])
    # Estaciones agrupadas por bloque espacial, para bajar cada bloque una sola vez
    grupos = {}
    for n, (i, j) in enumerate(ij):
        grupos.setdefault((i // BLOQUE_XY, j // BLOQUE_XY), []).append(n)
    primero = int((INICIO - ORIGEN) / pd.Timedelta("1h")) // BLOQUE_T
    bloques = range(primero, (total - 1) // BLOQUE_T + 1)
    CACHE.mkdir(parents=True, exist_ok=True)

    def leer(var, nivel, b):
        destino = CACHE / f"{var}{nivel or ''}_{b}.npy"
        if destino.exists():
            return
        t = slice(b * BLOQUE_T, min((b + 1) * BLOQUE_T, total))
        sal = np.empty((t.stop - t.start, len(ij)), "float32")
        for ns in grupos.values():
            i, j = ij[ns, 0], ij[ns, 1]
            caja = (slice(i.min(), i.max() + 1), slice(j.min(), j.max() + 1))
            x = alt[var][(t, niveles.index(nivel), *caja)] if nivel else sup[var][(t, *caja)]
            sal[:, ns] = x[:, i - i.min(), j - j.min()]
        tmp = destino.with_suffix(".tmp")
        with open(tmp, "wb") as f:
            np.save(f, sal)
        os.replace(tmp, destino)

    tareas = [(v, n, b) for v, n in [(s, None) for s in SUPERFICIE] + ALTURA for b in bloques]
    t0 = time.time()
    with ThreadPoolExecutor(HILOS) as ex:
        for k, fut in enumerate(as_completed([ex.submit(leer, *x) for x in tareas]), 1):
            fut.result()
            if k % 50 == 0 or k == len(tareas):
                print(f"{k}/{len(tareas)} en {time.time() - t0:.0f} s", flush=True)
    return bloques


def rocio(q, p):
    """Punto de rocío (°C) a partir de humedad específica (kg/kg) y presión (hPa)."""
    e = np.maximum(q, 1e-7) * p / (0.622 + 0.378 * np.maximum(q, 1e-7))
    x = np.log(e / 6.112)
    return 243.5 * x / (17.67 - x)


def resumir(bloques):
    h = {n: np.concatenate([np.load(CACHE / f"{n}_{b}.npy") for b in bloques])
         for n in SUPERFICIE + [f"{v}{p}" for v, p in ALTURA]}
    utc = ORIGEN + pd.to_timedelta(np.arange(len(h["cape"])) + bloques[0] * BLOQUE_T, unit="h")
    local = utc - pd.Timedelta("3h")  # Mendoza, UTC-3

    t = {p: h[f"t{p}"] - 273.15 for p in (850, 700, 600, 500)}
    alt = {p: h[f"z{p}"] / 9.80665 for p in (850, 700, 600, 500)}
    td850, td700 = rocio(h["q850"], 850), rocio(h["q700"], 700)
    # Altura de 0 °C: el cruce más alto entre 850 y 500 hPa; se recorta a esa capa si no hay cruce
    iso0 = np.where(t[500] > 0, alt[500], alt[850])
    for a, b in ((850, 700), (700, 600), (600, 500)):
        cruza = (t[a] > 0) & (t[b] <= 0)
        with np.errstate(divide="ignore", invalid="ignore"):
            iso0 = np.where(cruza, alt[a] + (alt[b] - alt[a]) * t[a] / (t[a] - t[b]), iso0)
    cortante = np.hypot(h["u500"] - h["u10"], h["v500"] - h["v10"])
    cape = np.maximum(h["cape"], 0)
    horario = {
        "cape": cape,
        "agua_precipitable": h["tcwv"],
        "cortante_10m_500": cortante,
        "cape_cortante": np.sqrt(2 * cape) * cortante,
        "isoterma_0": iso0,
        "gradiente_700_500": (t[700] - t[500]) / (alt[500] - alt[700]) * 1000,
        "t500": t[500],
        "indice_k": t[850] - t[500] + td850 - (t[700] - td700),
        "rocio_2m": h["d2m"] - 273.15,
    }
    partes = []
    for n, est in enumerate(ESTACIONES):
        x = pd.DataFrame({k: v[:, n] for k, v in horario.items()}, index=local)
        dia, hora = x.index.normalize(), x.index.hour
        r = {}
        manana = x[hora == 9]  # 12 UTC: antes de la convección de la tarde
        manana.index = manana.index.normalize()
        for k in x:
            r[k + "_9h"] = manana[k]
        tarde = x[hora >= 12].groupby(dia[hora >= 12])
        for k in ("cape", "agua_precipitable", "cape_cortante", "indice_k", "rocio_2m", "gradiente_700_500"):
            r[k + "_max_tarde"] = tarde[k].max()
        for k in ("cortante_10m_500", "isoterma_0", "t500"):
            r[k + "_media_tarde"] = tarde[k].mean()
        # cp a una hora dada acumula la hora anterior
        cp = pd.Series(h["cp"][:, n] * 1000, index=local - pd.Timedelta("1h"))
        r["lluvia_convectiva"] = cp.groupby(cp.index.normalize()).sum()
        completos = x.groupby(dia).size()
        d = pd.DataFrame(r).loc[lambda d: d.index.isin(completos[completos == 24].index)]
        d.insert(0, "station_name", est)
        partes.append(d)
    s = pd.concat(partes).rename_axis("date").reset_index()
    s = s[s["date"] >= INICIO].sort_values(["date", "station_name"])
    s.to_csv(SALIDA, index=False, float_format="%.4g", compression={"method": "gzip", "mtime": 0})
    print(f"{SALIDA.name}: {s.shape}, {s.date.min():%Y-%m-%d} a {s.date.max():%Y-%m-%d}, nulos {int(s.isna().sum().sum())}")


if __name__ == "__main__":
    resumir(descargar())
