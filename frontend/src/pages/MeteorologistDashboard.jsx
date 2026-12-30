import React, { useState, useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import SatelliteViewer from '../components/dashboard/SatelliteViewer';
import StormVariables from '../components/dashboard/StormVariables';
import MapComponent from '../components/dashboard/MapComponent';
import { generateReport } from '../api/reports';
import { getStormVariables } from '../api/weather';

// --- Corrección del ícono de Leaflet ---
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MeteorologistDashboard() {
  const [coords, setCoords] = useState({ lat: -32.89, lon: -68.84 });
  const [forecast, setForecast] = useState({ hours: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const [reportError, setReportError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    let current = true; // Si se elige otro punto antes de que llegue la respuesta, se descarta
    setForecast({ hours: null, error: null });
    getStormVariables(coords)
      .then((data) => current && setForecast({ hours: data.horas, error: null }))
      .catch((err) => current && setForecast({ hours: null, error: err.message }));
    return () => { current = false; };
  }, [coords, attempt]);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setReportError(null);
    try {
      await generateReport(coords.lat, coords.lon);
    } catch (err) {
      setReportError(err.message || 'Ocurrió un error al generar el reporte.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Meteorología</h1>
          <p className="text-gray-600 dark:text-gray-300">Tocá el mapa para elegir un punto. Ahora: {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}</p>
        </div>
        <button onClick={handleGenerateReport} disabled={isGenerating} className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-gray-500">
          {isGenerating ? 'Generando reporte...' : 'Descargar reporte PDF'}
        </button>
      </div>
      {reportError && <p role="alert" className="mb-4 text-red-700 dark:text-red-400">{reportError}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MapComponent coords={coords} onMapClick={({ lat, lng }) => setCoords({ lat, lon: lng })} />
        <SatelliteViewer coords={coords} />
      </div>

      <section className="mt-6 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-4 sm:p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold">Variables de tormenta, próximas 48 horas</h2>
        <p className="mt-1 mb-5 text-gray-600 dark:text-gray-300">
          Pronóstico de Open-Meteo, en hora de Mendoza. Sirven para entender el ambiente: en nuestra evaluación no mejoraron
          de forma demostrable a la lluvia pronosticada para anticipar granizo.
        </p>
        {forecast.hours && <StormVariables hours={forecast.hours} />}
        {forecast.error && (
          <div role="alert">
            <p className="text-red-700 dark:text-red-400">{forecast.error}</p>
            <button onClick={() => setAttempt(attempt + 1)} className="mt-3 px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700">Reintentar</button>
          </div>
        )}
        {!forecast.hours && !forecast.error && <p className="py-16 text-center text-gray-600 dark:text-gray-300">Cargando pronóstico...</p>}
      </section>
    </div>
  );
}

export default MeteorologistDashboard;
