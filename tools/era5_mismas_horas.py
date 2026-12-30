"""ERA5 a las mismas fechas y horas que el pronóstico de GEFS, para compararlos.

Lee data/raw/era5_cache/ (lo genera tools/descargar_era5.py) y usa las mismas unidades
que tools/descargar_gefs.py: °C, m, kg/kg y mm.

    .venv-era5/Scripts/python tools/era5_mismas_horas.py
"""
import numpy as np
import pandas as pd

from descargar_era5 import ALTURA, BLOQUE_T, CACHE, ESTACIONES, ORIGEN, RAIZ
from descargar_gefs import elegir_fechas
from descargar_gefs_operativo import fechas_prueba

bloques = sorted(int(p.stem.split("_")[1]) for p in CACHE.glob("cape_*.npy"))
serie = lambda n: np.concatenate([np.load(CACHE / f"{n}_{b}.npy") for b in bloques])


def extraer(fechas, salida):
    fechas = pd.Series(fechas)
    base = ((fechas - ORIGEN) / pd.Timedelta("1h")).astype(int).to_numpy() - bloques[0] * BLOQUE_T  # 00 UTC del día
    sal = {}
    for n in ["cape", "tcwv", "d2m", "u10", "v10"] + [f"{v}{p}" for v, p in ALTURA]:
        x = serie(n)
        x = x - 273.15 if n[0] == "t" and n != "tcwv" or n == "d2m" else x / 9.80665 if n[0] == "z" else x
        sal[n + "_36"], sal[n + "_45"] = x[base + 12], x[base + 21]
    cp = serie("cp") * 1000
    for a in (36, 42):  # cada hora acumula la anterior
        sal[f"lluvia_convectiva_{a}"] = sum(cp[base + a - 24 + h] for h in range(1, 7))
    s = pd.DataFrame({k: v.ravel() for k, v in sal.items()})
    s.insert(0, "station_name", list(ESTACIONES) * len(fechas))
    s.insert(0, "date", np.repeat(fechas.to_numpy(), len(ESTACIONES)))
    s.to_csv(RAIZ / "data/processed" / salida, index=False, float_format="%.6g", compression={"method": "gzip", "mtime": 0})
    print(f"{salida}: {s.shape}, nulos {int(s.isna().sum().sum())}")


if __name__ == "__main__":
    extraer(elegir_fechas()["date"], "era5_mismas_horas.csv.gz")
    extraer(fechas_prueba(), "era5_mismas_horas_2025_2026.csv.gz")
