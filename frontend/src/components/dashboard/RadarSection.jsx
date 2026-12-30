import React, { useState, useEffect } from 'react';
import { getSatelliteImage } from '../../api/satellite';
import SatelliteImage, { SATELLITE_RATIO, SatelliteTime } from './SatelliteImage';

const BAND = 13; // Infrarroja: la única que entrega el servidor

// Mismos colores que usa el servidor para dibujar la imagen (matplotlib), de -80 a 40 °C
const PALETTES = {
  inferno: 'linear-gradient(to right, #000004, #210c4a, #57106e, #8a226a, #bc3754, #e45a31, #f98e09, #f9cb35, #fcffa4)',
  gray: 'linear-gradient(to right, #000000, #ffffff)',
};
const TICKS = ['−80', '−50', '−20', '10', '40 °C'];

const GEO_ERRORS = {
  1: 'El navegador tiene bloqueado el permiso de ubicación para este sitio. Habilitalo desde el ícono a la izquierda de la dirección y probá de nuevo.',
  2: 'Tu dispositivo no pudo determinar dónde estás. Fijate que la ubicación esté activada en su configuración.',
  3: 'La ubicación tardó demasiado en llegar. Probá de nuevo.',
};

const outlineButton = 'border border-gray-400 dark:border-gray-500 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 px-4 py-2 rounded-md disabled:text-gray-500 dark:disabled:text-gray-400';
const zoomButton = 'bg-black/60 text-white w-11 h-11 rounded-full text-2xl leading-none hover:bg-black/80 disabled:opacity-40';

const RadarSection = () => {
  const [palette, setPalette] = useState('inferno');
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const loadImage = async (location) => {
    setLoading(true);
    setError(null);
    try {
      setImage(await getSatelliteImage(BAND, palette, location));
    } catch (err) {
      setImage(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial y cambio de paleta: conserva la ubicación si se está mostrando
  useEffect(() => {
    loadImage(coords);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette]);

  const showLocation = (location) => {
    setCoords(location);
    loadImage(location);
  };

  const handleToggleLocation = () => {
    setGeoError(null);
    if (coords) {
      showLocation(null);
      return;
    }
    if (!navigator.geolocation) {
      setGeoError('Este navegador no permite obtener la ubicación.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        showLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      (err) => {
        setLocating(false);
        setGeoError(GEO_ERRORS[err.code] ?? 'No se pudo obtener tu ubicación.');
      },
      // Cada píxel mide unos 2 km: no hace falta la ubicación precisa, que demora más
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }
    );
  };

  return (
    <section className="bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-bold">Imagen satelital GOES-19</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Banda 13, infrarroja: muestra la temperatura de las nubes o, si está despejado, la del suelo.</p>
      <SatelliteTime iso={image?.image_time} />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Colores
          <select
            className="mt-1 block px-3 py-2 border border-gray-400 dark:border-gray-500 rounded-md bg-white dark:bg-gray-900"
            value={palette}
            onChange={(e) => setPalette(e.target.value)}
          >
            <option value="inferno">En color</option>
            <option value="gray">Escala de grises</option>
          </select>
        </label>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md disabled:bg-gray-500" onClick={() => loadImage(coords)} disabled={loading}>
          {loading ? 'Actualizando...' : 'Actualizar'}
        </button>
        <button className={outlineButton} onClick={handleToggleLocation} disabled={loading || locating}>
          {locating ? 'Obteniendo ubicación...' : (coords ? 'Ocultar mi ubicación' : 'Mostrar mi ubicación')}
        </button>
      </div>

      {geoError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">{geoError}</p>}

      {/* Entra completa en la pantalla; solo se desplaza al acercar */}
      <div className="mt-4 mx-auto" style={{ width: `min(100%, calc(75vh * ${SATELLITE_RATIO}))` }}>
        <div className="relative rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-900" style={{ aspectRatio: SATELLITE_RATIO }}>
          {image && !loading && (
            <>
              <div className={`h-full ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'}`} tabIndex={zoom > 1 ? 0 : undefined}>
                <div style={{ width: `${zoom * 100}%` }}>
                  <SatelliteImage src={image.image} alt="Imagen infrarroja de Mendoza tomada por el satélite GOES-19" />
                </div>
              </div>
              <div className="absolute top-3 right-5 flex flex-col gap-2">
                <button type="button" className={zoomButton} onClick={() => setZoom(Math.min(zoom + 0.5, 3))} disabled={zoom >= 3} aria-label="Acercar">+</button>
                <button type="button" className={zoomButton} onClick={() => setZoom(Math.max(zoom - 0.5, 1))} disabled={zoom <= 1} aria-label="Alejar">−</button>
              </div>
            </>
          )}
          {(loading || error) && (
            <p role={error ? 'alert' : 'status'} className="absolute inset-0 flex items-center justify-center p-6 text-center">
              {loading ? 'Buscando la imagen más reciente...' : error}
            </p>
          )}
        </div>

        <div className="mt-3" role="img" aria-label="Escala de colores: de −80 grados, lo más oscuro, a 40 grados, lo más claro">
          <div className="h-4 rounded border border-gray-300 dark:border-gray-600" style={{ background: PALETTES[palette] }} />
          <div className="mt-1 flex justify-between text-sm tabular-nums">{TICKS.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Lo más oscuro es lo más frío: suelen ser nubes altas.</p>
      </div>
    </section>
  );
};

export default RadarSection;
