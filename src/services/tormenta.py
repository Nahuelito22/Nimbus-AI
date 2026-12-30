"""Pronóstico horario de variables de tormenta para la vista de Meteorología."""
import math
import time

import requests

URL = "https://api.open-meteo.com/v1/forecast"
HORAS = 48
SEGUNDOS_CACHE = 900
MAX_PUNTOS_EN_CACHE = 200
VARIABLES = (
    "temperature_2m", "relative_humidity_2m", "precipitation", "cape", "lifted_index",
    "convective_inhibition", "freezing_level_height",
    "wind_speed_10m", "wind_direction_10m", "wind_speed_500hPa", "wind_direction_500hPa",
)
_cache = {}


def cortante(vel_abajo, dir_abajo, vel_arriba, dir_arriba):
    """Módulo de la diferencia vectorial del viento entre dos niveles, en la unidad de las velocidades."""
    if None in (vel_abajo, dir_abajo, vel_arriba, dir_arriba):
        return None
    a, b = math.radians(dir_abajo), math.radians(dir_arriba)
    return math.hypot(vel_arriba * math.sin(b) - vel_abajo * math.sin(a),
                      vel_arriba * math.cos(b) - vel_abajo * math.cos(a))


def variables_de_tormenta(lat, lon):
    punto = (round(lat, 2), round(lon, 2))
    guardado = _cache.get(punto)
    if guardado and time.monotonic() < guardado[0]:
        return guardado[1]

    r = requests.get(URL, timeout=15, params={
        "latitude": punto[0], "longitude": punto[1], "hourly": ",".join(VARIABLES),
        "forecast_hours": HORAS, "wind_speed_unit": "ms", "timezone": "America/Argentina/Mendoza",
    })
    r.raise_for_status()
    h = r.json()["hourly"]
    horas = []
    for i, hora in enumerate(h["time"]):
        v = {k: h[k][i] for k in VARIABLES}
        c = cortante(v["wind_speed_10m"], v["wind_direction_10m"], v["wind_speed_500hPa"], v["wind_direction_500hPa"])
        horas.append({
            "hora": hora,
            "temperatura": v["temperature_2m"],
            "humedad": v["relative_humidity_2m"],
            "viento": v["wind_speed_10m"],
            "lluvia": v["precipitation"],
            "cape": v["cape"],
            "lifted_index": v["lifted_index"],
            "inhibicion": v["convective_inhibition"],
            "isoterma_0": v["freezing_level_height"],
            "cortante": None if c is None else round(c, 1),
        })
    datos = {"horas": horas}
    if len(_cache) >= MAX_PUNTOS_EN_CACHE:
        _cache.clear()
    _cache[punto] = (time.monotonic() + SEGUNDOS_CACHE, datos)
    return datos
