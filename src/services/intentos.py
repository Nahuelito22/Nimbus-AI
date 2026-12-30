"""Límite de intentos por clave, en memoria. Alcanza porque el servidor corre con un solo proceso."""
import threading
import time

VENTANA_SEGUNDOS = 15 * 60
MAXIMOS = {"login": 10, "codigo": 5, "correo": 3}

_registro = {}
_candado = threading.Lock()


def _recientes(clave, ahora):
    return [t for t in _registro.get(clave, []) if ahora - t < VENTANA_SEGUNDOS]


def registrar_intento(accion, email):
    """Suma un intento. Devuelve False, sin sumarlo, si ya se llegó al máximo de la ventana."""
    clave, ahora = (accion, str(email).strip().lower()), time.monotonic()
    with _candado:
        if len(_registro) > 5000:
            for otra in [c for c in _registro if not _recientes(c, ahora)]:
                del _registro[otra]
        intentos = _recientes(clave, ahora)
        permitido = len(intentos) < MAXIMOS[accion]
        _registro[clave] = intentos + [ahora] if permitido else intentos
        return permitido


def olvidar_intentos(accion=None, email=None):
    with _candado:
        if accion is None:
            _registro.clear()
        else:
            _registro.pop((accion, str(email).strip().lower()), None)
