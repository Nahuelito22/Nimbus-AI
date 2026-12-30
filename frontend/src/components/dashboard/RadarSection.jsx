import React, { useState, useEffect } from 'react';
import { getSatelliteImage } from '../../api/satellite';

const BAND = 13; // Infrarroja: la única que entrega el servidor

const RadarSection = () => {
  const [palette, setPalette] = useState('inferno');
  const [radarImage, setRadarImage] = useState('');
  const [legendImage, setLegendImage] = useState('');
  const [radarIsLoading, setRadarIsLoading] = useState(false);
  const [radarError, setRadarError] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Nueva state para marcador y geolocalización
  const [showMarker, setShowMarker] = useState(false);
  const [coords, setCoords] = useState(null);
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [geoError, setGeoError] = useState(null);

  // fetchImage ahora acepta opciones (marker, lat, lon, force)
  const handleFetchRadarImage = async ({ marker = false, lat = null, lon = null, force = false } = {}) => {
    setRadarIsLoading(true);
    setRadarError(null);
    try {
      const data = await getSatelliteImage(BAND, palette, {
        showMarker: marker,
        lat,
        lon,
        forceRefresh: force
      });

      // Ahora esperamos la estructura del backend: { image, legend, cached, ... }
      if (data && data.image) {
        setRadarImage(data.image);
        setLegendImage(data.legend || '');
        setRadarError(null);
      } else {
        setRadarError(data.error || 'No se pudo cargar la imagen satelital.');
        setRadarImage('');
        setLegendImage('');
      }
    } catch (err) {
      setRadarError(err.message || 'Error al obtener la imagen satelital.');
      setRadarImage('');
      setLegendImage('');
    } finally {
      setRadarIsLoading(false);
    }
  };

  // Carga inicial y cambio de paleta: conserva la ubicación si se está mostrando
  useEffect(() => {
    handleFetchRadarImage({ marker: showMarker, lat: coords?.latitude ?? null, lon: coords?.longitude ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette]);

  const handleRefresh = () => {
    // respetar si actualmente se muestra el marker: refrescar manteniendo su estado
    handleFetchRadarImage({
      marker: showMarker,
      lat: coords ? coords.latitude : null,
      lon: coords ? coords.longitude : null,
      force: true
    });
  };

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.25, 1));
  };

  // Manejo del toggle de ubicación
  const handleToggleMarker = () => {
    setGeoError(null);
    if (!showMarker) {
      // activar -> pedir geolocalización
      if (!navigator.geolocation) {
        setGeoError('Este navegador no permite obtener la ubicación.');
        return;
      }
      setLoadingGeo(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setCoords({ latitude, longitude });
          setShowMarker(true);
          setLoadingGeo(false);
          // pedir imagen con marker
          handleFetchRadarImage({ marker: true, lat: latitude, lon: longitude });
        },
        (err) => {
          console.error('Error geolocalización:', err);
          setLoadingGeo(false);
          setGeoError('No se pudo obtener tu ubicación. Revisa el permiso del navegador.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      // desactivar -> pedir versión sin marker
      setShowMarker(false);
      setCoords(null);
      handleFetchRadarImage({ marker: false });
    }
  };

  // Explicación de colores según la paleta
  const getColorExplanation = () => {
    switch(palette) {
      case 'inferno':
        return (
          <p className="text-sm text-gray-600 text-center mt-2">
            <span className="text-purple-800 font-semibold">Morados</span>: Temperaturas muy frías 
            → <span className="text-yellow-500 font-semibold">Amarillos/Rojos</span>: Temperaturas cálidas
          </p>
        );
      case 'gray':
        return (
          <p className="text-sm text-gray-600 text-center mt-2">
            <span className="text-black font-semibold">Negros</span>: Temperaturas frías 
            → <span className="text-gray-400 font-semibold">Blancos</span>: Temperaturas cálidas
          </p>
        );
      default:
        return (
          <p className="text-sm text-gray-600 text-center mt-2">
            Paleta de colores para visualización de temperaturas
          </p>
        );
    }
  };

  return (
    <div className="bg-white text-gray-800 p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Imagen satelital GOES-19</h2>
      <p className="-mt-3 mb-4 text-sm text-gray-600">Banda 13, infrarroja: muestra la temperatura de las nubes.</p>
      
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="satellite-palette" className="block text-gray-700 mb-2 text-sm font-medium">Colores:</label>
          <select
            id="satellite-palette"
            className="w-full px-3 py-2 border rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            value={palette}
            onChange={(e) => setPalette(e.target.value)}
          >
            <option value="inferno">En color</option>
            <option value="gray">Escala de grises</option>
          </select>
        </div>
        
        <div>
          <button
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md disabled:bg-gray-400"
            onClick={handleRefresh}
            disabled={radarIsLoading}
          >
            {radarIsLoading ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        <div>
          <button
            className="border border-gray-400 bg-white text-gray-800 hover:bg-gray-100 px-4 py-2 rounded-md disabled:text-gray-500"
            onClick={handleToggleMarker}
            disabled={radarIsLoading || loadingGeo}
          >
            {loadingGeo ? 'Obteniendo ubicación...' : (showMarker ? 'Ocultar mi ubicación' : 'Mostrar mi ubicación')}
          </button>
        </div>
      </div>
      
      {geoError && <p role="alert" className="mb-4 text-sm text-red-700">{geoError}</p>}

      <div className="relative">
      <div className={`border rounded-lg overflow-auto max-h-[80vh] bg-gray-800 min-h-[200px] ${radarImage && !radarIsLoading ? '' : 'flex items-center justify-center'}`}>
        {radarError && !radarIsLoading && <p className="text-red-400 p-4">{radarError}</p>}
        {radarIsLoading ? (
          <p className="text-white">Buscando imagen satelital más reciente...</p>
        ) : radarImage ? (
          <>
            <img 
              id="radar-image" 
              src={radarImage} 
              alt="Imagen infrarroja de Mendoza tomada por el satélite GOES-19" 
              className="block h-auto max-w-none"
              style={{ width: `${zoomLevel * 100}%` }}
              onError={(e) => {
                console.error('Error al cargar la imagen:', e);
                e.target.src = 'https://placehold.co/600x400/111827/FFFFFF?text=Error+al+cargar+imagen';
              }}
            />
          </>
        ) : (
          <p className="text-white">No hay imagen disponible</p>
        )}
      </div>
      {radarImage && !radarIsLoading && (
        <div className="absolute top-3 right-5 flex flex-col gap-2">
          <button
            type="button"
            className="bg-black/60 text-white w-11 h-11 rounded-full text-2xl leading-none hover:bg-black/80 disabled:opacity-40"
            onClick={handleZoomIn}
            disabled={zoomLevel >= 3}
            aria-label="Acercar"
          >
            +
          </button>
          <button
            type="button"
            className="bg-black/60 text-white w-11 h-11 rounded-full text-2xl leading-none hover:bg-black/80 disabled:opacity-40"
            onClick={handleZoomOut}
            disabled={zoomLevel <= 1}
            aria-label="Alejar"
          >
            −
          </button>
        </div>
      )}
      </div>
      
      {legendImage && (
        <div className="mt-4">
          <h3 className="text-lg font-semibold mb-2 text-center">Leyenda de Temperatura</h3>
          <div className="flex justify-center items-center">
            <span className="text-sm mr-2">Frío</span>
            <img 
              src={legendImage} 
              alt="Leyenda de colores" 
              className="h-12 mx-2"
              onError={(e) => {
                console.error('Error al cargar la leyenda:', e);
                e.target.style.display = 'none';
              }}
            />
            <span className="text-sm ml-2">Cálido</span>
          </div>
          {getColorExplanation()}
        </div>
      )}
    </div>
  );
};

export default RadarSection;
