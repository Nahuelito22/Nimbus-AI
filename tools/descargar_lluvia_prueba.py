"""Descarga la lluvia diaria de Open-Meteo para la prueba 2025-2026.

Usa las coordenadas y la zona horaria del notebook 04, salvo la longitud de Mendoza Aero:
con -68.78 Open-Meteo devuelve hoy otra celda que la del dataset, y con -68.70 la misma.
Antes de guardar, comprueba que la consulta reproduce la lluvia de entrenamiento de
2017-2024. No se compara antes de 2017 porque Open-Meteo usa otra fuente (ERA5) y el
dataset quedó con otras celdas en Aero y Malargüe.

Uso: venv/Scripts/python.exe tools/descargar_lluvia_prueba.py
"""
import json
import urllib.request
from pathlib import Path
from urllib.parse import urlencode

import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "data/processed/lluvia_prueba_2025_2026.csv"
ESTACIONES = {
    "MENDOZA AERO, AR": (-32.83, -68.70),
    "SAN MARTIN, AR": (-33.08, -68.48),
    "SAN RAFAEL, AR": (-34.58, -68.33),
    "MALARGUE, AR": (-35.48, -69.58),
}


def bajar(desde, hasta):
    partes = []
    for nombre, (lat, lon) in ESTACIONES.items():
        q = urlencode({"latitude": lat, "longitude": lon, "start_date": desde, "end_date": hasta,
                       "daily": "precipitation_sum", "timezone": "auto"})
        with urllib.request.urlopen(f"https://archive-api.open-meteo.com/v1/archive?{q}", timeout=90) as r:
            d = json.load(r)["daily"]
        partes.append(pd.DataFrame({"date": pd.to_datetime(d["time"]), "station_name": nombre,
                                    "om_precipitation_sum": d["precipitation_sum"]}))
    return pd.concat(partes, ignore_index=True)


if __name__ == "__main__":
    ref = pd.read_csv(RAIZ / "data/processed/dataset_final_corregido.csv.gz", parse_dates=["date"], low_memory=False)
    for desde, hasta in [("2017-01-01", "2024-12-31")]:
        c = bajar(desde, hasta).merge(ref[["date", "station_name", "om_precipitation_sum"]].dropna(),
                                      on=["date", "station_name"], suffixes=("", "_ref"))
        igual = (c["om_precipitation_sum"] - c["om_precipitation_sum_ref"]).abs() <= 0.1
        por_estacion = igual.groupby(c["station_name"]).mean()
        print(f"Control {desde[:4]}-{hasta[:4]}: {len(c)} filas, iguales a 0,1 mm: {por_estacion.round(3).to_dict()}")
        if len(c) < 1000 or por_estacion.min() < 0.98 or len(por_estacion) < 4:
            raise SystemExit("La consulta no reproduce los datos de entrenamiento; no se guarda nada.")
    prueba = bajar("2025-01-01", "2026-06-29")
    assert prueba["om_precipitation_sum"].notna().all() and len(prueba) == 4 * 545
    prueba.to_csv(SALIDA, index=False)
    print(f"{len(prueba)} filas en {SALIDA.name}")
