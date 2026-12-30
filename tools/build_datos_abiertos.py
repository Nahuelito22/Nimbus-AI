"""Genera los archivos de la página de Datos a partir del dataset corregido.

Salidas en frontend/public/dataset/:
  nimbus-granizo-mendoza-2000-2024.zip  (CSV completo + LEEME.txt)
  dias.json                             (columnas principales, para explorar en la web)

Uso (desde la raíz del repo): venv/Scripts/python.exe tools/build_datos_abiertos.py
"""
import json
import zipfile
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "data/processed/dataset_final_corregido.csv.gz"
SALIDA = RAIZ / "frontend/public/dataset"
NOMBRES = {
    "MALARGUE, AR": "Malargüe",
    "MENDOZA AERO, AR": "Mendoza Aeropuerto",
    "MENDOZA OBSERVATORIO, AR": "Mendoza Observatorio",
    "SAN MARTIN, AR": "San Martín",
    "SAN RAFAEL, AR": "San Rafael",
}
COLUMNAS = ["om_temperature_2m_max", "om_temperature_2m_min", "om_precipitation_sum", "om_wind_gusts_10m_max"]
LEEME = """NIMBUS - Días y granizo reportado en Mendoza, Argentina, 2000-2024
https://nimbusai.com.ar/datos

Una fila por día y estación.

ANTES DE USARLO
- granizo = 0 significa que NO SE ENCONTRÓ un reporte, no que no haya caído granizo.
  Las etiquetas salen de noticias y de TuTiempo.
- Excluir las filas con etiqueta_dudosa = 1: no se pudo confirmar la fecha o el lugar.
- La lluvia de Open-Meteo cambia de fuente en 2017: no comparar directamente antes y después.

COLUMNAS
- date, station_name, latitude, longitude: día y estación.
- granizo: 1 si hay un reporte de granizo para ese día y zona.
- etiqueta_dudosa: 1 si la etiqueta no se pudo confirmar.
- PRCP, SNWD, TAVG, TMAX, TMIN: medidas de la estación (NOAA). Tienen muchos faltantes.
- om_*: datos diarios de Open-Meteo para las coordenadas de la estación (temperaturas en grados C,
  lluvia en mm, ráfagas en km/h, radiación en MJ/m2, presión en hPa).

FUENTES
NOAA; Open-Meteo (https://open-meteo.com, licencia CC BY 4.0); noticias y TuTiempo para el granizo.
Correcciones de etiquetas y código: https://github.com/Nahuelito22/Nimbus-AI
"""


def _agregar(zf, nombre, contenido):
    info = zipfile.ZipInfo(nombre, date_time=(2026, 1, 1, 0, 0, 0))  # fecha fija: mismo dato, mismo archivo
    info.compress_type = zipfile.ZIP_DEFLATED
    zf.writestr(info, contenido, compresslevel=9)


def main():
    df = pd.read_csv(ORIGEN).sort_values(["date", "station_name"])
    SALIDA.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(SALIDA / "nimbus-granizo-mendoza-2000-2024.zip", "w") as zf:
        _agregar(zf, "nimbus-granizo-mendoza-2000-2024.csv", df.to_csv(index=False, lineterminator="\n"))
        _agregar(zf, "LEEME.txt", LEEME)

    estaciones = sorted(df["station_name"].unique())
    # 0 sin reporte, 1 con granizo, 2 etiqueta dudosa
    estado = df["granizo"].where(df["etiqueta_dudosa"] == 0, 2)
    valores = df[COLUMNAS].round(1).astype(object).where(df[COLUMNAS].notna(), None)
    filas = [[d, estaciones.index(e), int(g), *v] for d, e, g, v in
             zip(df["date"], df["station_name"], estado, valores.values.tolist())]
    datos = {"estaciones": [NOMBRES[e] for e in estaciones], "filas": filas}
    (SALIDA / "dias.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")

    print(f"{len(filas)} filas, {int((estado == 1).sum())} con granizo, {int((estado == 2).sum())} dudosas")
    for f in sorted(SALIDA.iterdir()):
        print(f"{f.name}: {f.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
