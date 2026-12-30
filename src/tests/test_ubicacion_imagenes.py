import os

import pytest
from flask_jwt_extended import create_access_token

from src.app import app
from src.services import goes_service

UBICACION = '_marker_-32.8900_-68.8400'


@pytest.fixture
def imagenes():
    os.makedirs(goes_service.STATIC_FOLDER, exist_ok=True)
    creadas = []

    def crear(nombre):
        ruta = os.path.join(goes_service.STATIC_FOLDER, nombre)
        with open(ruta, 'wb') as archivo:
            archivo.write(b'png')
        # La caché compara con la hora UTC: se fija la fecha para que no dependa de la zona horaria.
        ahora = goes_service.datetime.utcnow().timestamp()
        os.utime(ruta, (ahora, ahora))
        creadas.append(ruta)
        return ruta

    yield crear
    for ruta in creadas:
        if os.path.exists(ruta):
            os.remove(ruta)


def _resultado(imagen, leyenda):
    return {'url': f'/static/{os.path.basename(imagen)}', 'legend_url': f'/static/{os.path.basename(leyenda)}', 'timestamp': 'x'}


@pytest.mark.parametrize('sufijo, queda', [(UBICACION, False), ('', True)])
def test_imagen_publica_no_conserva_la_ubicacion(monkeypatch, imagenes, sufijo, queda):
    imagen = imagenes(f'latest_band_99_prueba_99_prueba_t{sufijo}.png')
    leyenda = imagenes(f'legend_prueba_99_prueba_t{sufijo}.png')
    monkeypatch.setattr('src.app.get_latest_goes_image_url', lambda **_: _resultado(imagen, leyenda))

    respuesta = app.test_client().get('/api/satellite-image?band=99&palette=prueba')

    assert respuesta.status_code == 200
    assert respuesta.get_json()['image'].startswith('data:image/png')
    assert os.path.exists(imagen) is queda
    assert os.path.exists(leyenda) is queda


def test_producto_de_meteorologo_no_conserva_la_ubicacion(monkeypatch, imagenes, crear_cuenta):
    imagen = imagenes(f'latest_product_prueba_t{UBICACION}.png')
    leyenda = imagenes(f'legend_product_prueba_t{UBICACION}.png')
    monkeypatch.setattr('src.app.get_latest_goes_product', lambda **_: _resultado(imagen, leyenda))
    cuenta = crear_cuenta('meteorologo')
    token = create_access_token(identity=cuenta.email, additional_claims={'role': cuenta.role})

    respuesta = app.test_client().get('/api/meteorologist/satellite-product?product=prueba',
                                      headers={'Authorization': f'Bearer {token}'})

    assert respuesta.status_code == 200
    assert not os.path.exists(imagen)
    assert not os.path.exists(leyenda)


def test_la_cache_no_entrega_la_ubicacion_de_otra_persona(imagenes):
    clave = goes_service.get_cache_key(99, 'prueba')
    imagenes(f'latest_band_99_prueba_{clave}{UBICACION}.png')
    imagenes(f'legend_prueba_{clave}.png')

    assert goes_service.get_cached_image(clave) == (None, None)


def test_la_cache_sin_ubicacion_encuentra_su_archivo(imagenes):
    clave = goes_service.get_cache_key(99, 'prueba')
    imagen = imagenes(f'latest_band_99_prueba_{clave}.png')
    leyenda = imagenes(f'legend_prueba_{clave}.png')

    assert goes_service.get_cached_image(clave) == (imagen, leyenda)
