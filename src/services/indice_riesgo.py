"""Índice de riesgo de granizo para mañana, por zona, con la lluvia que pronostica GEFS.

Diseño, evidencia y límites: docs/diseno/indice-riesgo-manana.md. No es una probabilidad ni una alerta.
"""
from datetime import datetime, timedelta, timezone
import os
import threading
import time

import requests

from src.database import db
from src.models import IndiceRiesgo
from src.services.logger import app_logger

VERSION_REGLA = "lluvia-gefs-1"
CORTES_MM = (0.1, 1.0)  # percentiles 70 y 90 de 2000-2019 (tools/niveles_indice.py)
MESES_EVALUADOS = {11, 12, 1, 2, 3}
HORA_LOCAL = timezone(timedelta(hours=-3))
ESPERA_TRAS_ERROR = 300  # segundos: la ruta es pública y no debe insistirle a NOAA en cada pedido
BASE = "https://noaa-gefs-pds.s3.amazonaws.com"
# Las cuatro estaciones donde se evaluó el índice: (nombre, latitud, longitud)
ZONAS = {
    "gran_mendoza": ("Gran Mendoza y Valle de Uco", -32.83, -68.78),
    "este": ("Este", -33.08, -68.48),
    "sur": ("San Rafael y General Alvear", -34.58, -68.33),
    "malargue": ("Malargüe", -35.48, -69.58),
}
NOTA_MALARGUE = "En esta zona hubo solo 4 granizos en la evaluación: el nivel es menos confiable."

_candado = threading.Lock()
_memoria = {}  # último índice calculado por este proceso
_hoy = {}  # {fecha: mm por zona} del índice que se emitió ayer para hoy
_ultimo_error = {"fecha": None, "momento": 0.0}


def nivel(mm):
    return "bajo" if mm <= CORTES_MM[0] else "medio" if mm <= CORTES_MM[1] else "alto"


def _pedir(url, rango=None):
    r = requests.get(url, headers={"Range": f"bytes={rango}"} if rango else {}, timeout=15)
    r.raise_for_status()
    if rango and r.status_code != 206:
        raise ValueError("NOAA no respetó el rango pedido")
    return r.content


def _acumulado(corrida, desde):
    """Lluvia (mm) por zona en las 6 horas que empiezan `desde` horas después de la corrida."""
    from rasterio.io import MemoryFile  # acá, para que un problema con GDAL no impida arrancar el backend

    url = f"{BASE}/gefs.{corrida:%Y%m%d}/00/atmos/pgrb2sp25/gec00.t00z.pgrb2s.0p25.f{desde + 6:03d}"
    lineas = [x.split(":") for x in _pedir(url + ".idx").decode().splitlines()]
    for i, x in enumerate(lineas):
        if x[3:6] == ["APCP", "surface", f"{desde}-{desde + 6} hour acc fcst"]:
            fin = int(lineas[i + 1][1]) - 1 if i + 1 < len(lineas) else ""
            with MemoryFile(_pedir(url, f"{x[1]}-{fin}"), ext=".grib2") as m, m.open() as d:
                return [float(v[0]) for v in d.sample([(lon, lat) for _, lat, lon in ZONAS.values()])]
    raise ValueError(f"Falta la lluvia de {desde} a {desde + 6} h en {url}")


def leer_lluvia(corrida):
    """{zona: mm entre las 9 y las 21 h del día siguiente} según la corrida de las 00 UTC."""
    mm = {z: round(a + b, 2) for z, a, b in zip(ZONAS, _acumulado(corrida, 36), _acumulado(corrida, 42))}
    if not all(0 <= v < 1000 for v in mm.values()):  # también descarta NaN
        raise ValueError(f"Lluvia fuera de rango: {mm}")
    return mm


def _registra():
    """Solo registra el backend publicado (Hugging Face define SPACE_ID), no una prueba local."""
    return os.getenv("REGISTRAR_INDICE", "1" if os.getenv("SPACE_ID") else "0") == "1"


def _leer_registro(fecha):
    filas = IndiceRiesgo.query.filter_by(fecha_objetivo=fecha, version_regla=VERSION_REGLA).all()
    mm = {f.zona: f.lluvia_mm for f in filas}
    return mm if set(mm) == set(ZONAS) else None


def _registrar(fecha, corrida, mm):
    """Guarda el índice y devuelve lo que quedó registrado (otro proceso pudo ganar de mano)."""
    try:
        db.session.add_all([
            IndiceRiesgo(fecha_objetivo=fecha, zona=z, nivel=nivel(v), lluvia_mm=v, corrida=corrida, version_regla=VERSION_REGLA)
            for z, v in mm.items()
        ])
        db.session.commit()
    except Exception:
        db.session.rollback()
        previo = _leer_registro(fecha)
        if previo is None:
            raise
        return previo
    return mm


def _obtener(fecha, corrida):
    """(mm por zona, si quedó registrado); mm es None si no hay pronóstico."""
    with _candado:
        if _memoria.get("fecha") != fecha:
            mm, registrado = None, False
            if _registra():
                try:
                    mm = _leer_registro(fecha)
                    registrado = mm is not None
                except Exception as e:
                    db.session.rollback()
                    app_logger.error(f"Índice de riesgo: no se pudo leer el registro: {e}")
            if mm is None:
                if _ultimo_error["fecha"] == fecha and time.monotonic() - _ultimo_error["momento"] < ESPERA_TRAS_ERROR:
                    return None, False
                try:
                    mm = leer_lluvia(corrida)
                except Exception as e:
                    _ultimo_error.update(fecha=fecha, momento=time.monotonic())
                    app_logger.warning(f"Índice de riesgo: sin pronóstico para {fecha}: {e}")
                    return None, False
            _memoria.clear()
            _memoria.update(fecha=fecha, mm=mm, registrado=registrado, intento=None)
        reciente = _memoria["intento"] is not None and time.monotonic() - _memoria["intento"] < ESPERA_TRAS_ERROR
        if _registra() and not _memoria["registrado"] and not reciente:
            _memoria["intento"] = time.monotonic()
            try:
                _memoria["mm"] = _registrar(fecha, corrida, _memoria["mm"])
                _memoria["registrado"] = True
            except Exception as e:
                db.session.rollback()
                app_logger.error(f"Índice de riesgo: no se pudo registrar {fecha}: {e}")
        return dict(_memoria["mm"]), _memoria["registrado"]


def _zonas(mm):
    return [
        {"id": z, "nombre": datos[0], "nivel": nivel(mm[z]), "lluvia_mm": mm[z], "nota": NOTA_MALARGUE if z == "malargue" else None}
        for z, datos in ZONAS.items()
    ]


def indice_de_hoy(fecha):
    """El índice que se registró ayer para hoy, o None. Nunca se recalcula: es lo que se había dicho antes del día."""
    if fecha not in _hoy:
        try:
            mm = _leer_registro(fecha)
        except Exception as e:
            db.session.rollback()
            app_logger.error(f"Índice de riesgo: no se pudo leer el de hoy: {type(e).__name__}")
            mm = None
        if mm is None:
            return None
        _hoy.clear()
        _hoy[fecha] = mm
    return {"fecha": fecha.isoformat(), "zonas": _zonas(_hoy[fecha])}


def estado_del_registro(ahora=None):
    """Qué días quedaron registrados y cuáles faltan. Sin niveles: la búsqueda de granizos se hace sin mirarlos."""
    hoy = (ahora or datetime.now(timezone.utc)).astimezone(HORA_LOCAL).date()
    manana = hoy + timedelta(days=1)
    zonas = {}
    for fecha, zona in db.session.query(IndiceRiesgo.fecha_objetivo, IndiceRiesgo.zona).filter_by(version_regla=VERSION_REGLA):
        zonas.setdefault(fecha, set()).add(zona)
    completos = {f for f, z in zonas.items() if z == set(ZONAS)}
    desde = min(completos, default=None)
    dias = [desde + timedelta(days=i) for i in range((hoy - desde).days + 1)] if desde else []
    dias = [d for d in dias if d.month in MESES_EVALUADOS]
    return {
        "manana_en_temporada": manana.month in MESES_EVALUADOS, "manana_registrado": manana in completos,
        "desde": desde.isoformat() if desde else None, "dias": len(dias),
        "registrados": sum(d in completos for d in dias),
        "faltantes": [d.isoformat() for d in dias if d not in completos],
    }


def indice_para_manana(ahora=None):
    """Respuesta de la API. `estado`: "ok", "fuera_de_temporada" o "sin_dato"."""
    hoy = (ahora or datetime.now(timezone.utc)).astimezone(HORA_LOCAL).date()
    fecha = hoy + timedelta(days=1)
    corrida = datetime(hoy.year, hoy.month, hoy.day)  # 00 UTC = 21 h de ayer en Mendoza
    salida = {
        "estado": "ok", "fecha_objetivo": fecha.isoformat(), "experimental": True,
        "version_regla": VERSION_REGLA, "corrida_utc": None, "registrado": False, "zonas": [],
        "hoy": indice_de_hoy(hoy),
        "aviso": "Índice experimental: no es una probabilidad ni una alerta. "
                 "Para alertas oficiales, consultá al SMN y a Defensa Civil.",
    }
    if fecha.month not in MESES_EVALUADOS:
        return {**salida, "estado": "fuera_de_temporada"}
    mm, salida["registrado"] = _obtener(fecha, corrida)
    if mm is None:
        return {**salida, "estado": "sin_dato"}
    salida["corrida_utc"] = corrida.isoformat() + "Z"
    salida["zonas"] = _zonas(mm)
    return salida
