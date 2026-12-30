import React, { useCallback, useEffect, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getRiskIndex } from '../../api/riskIndex';

// Frecuencias de la evaluación 2025-2026 (tools/niveles_indice.py). "Bajo" no va en verde: no es "sin riesgo".
const LEVELS = {
  bajo: { label: 'Bajo', color: '#64748b', badge: 'bg-slate-100 text-slate-800 border-slate-400', rain: 'hasta 0,1 mm', frequency: '1 de cada 80' },
  medio: { label: 'Medio', color: '#d97706', badge: 'bg-amber-100 text-amber-900 border-amber-500', rain: 'más de 0,1 y hasta 1 mm', frequency: '1 de cada 11' },
  alto: { label: 'Alto', color: '#b91c1c', badge: 'bg-red-100 text-red-900 border-red-600', rain: 'más de 1 mm', frequency: '1 de cada 5' },
};

// Puntos donde se evaluó el índice, los mismos que usa src/services/indice_riesgo.py
const POINTS = {
  gran_mendoza: [-32.83, -68.78],
  este: [-33.08, -68.48],
  sur: [-34.58, -68.33],
  malargue: [-35.48, -69.58],
};

const formatDate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
};

const formatRain = (mm) => mm.toLocaleString('es-AR', { maximumFractionDigits: 2 });

const Message = ({ children }) => (
  <div className="p-4 rounded-md border border-gray-300 bg-gray-50 text-gray-700">{children}</div>
);

const ZoneCard = ({ zone }) => {
  const level = LEVELS[zone.nivel];
  return (
    <li className="p-4 border border-gray-200 rounded-lg">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-gray-900">{zone.nombre}</h3>
        <span className={`shrink-0 px-3 py-1 rounded-full border text-sm font-bold ${level.badge}`}>{level.label}</span>
      </div>
      <p className="mt-1 text-sm text-gray-600">Lluvia pronosticada de 9 a 21 h: {formatRain(zone.lluvia_mm)} mm</p>
      {zone.nota && <p className="mt-1 text-sm text-gray-600">{zone.nota}</p>}
    </li>
  );
};

const RiskIndexPanel = () => {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setData(null);
    setFailed(false);
    getRiskIndex().then(setData).catch((err) => {
      console.error('Error al obtener el índice de riesgo:', err);
      setFailed(true);
    });
  }, []);

  useEffect(load, [load]);

  const ready = data?.estado === 'ok';

  return (
    <section className="bg-white p-4 sm:p-6 rounded-lg shadow-md" aria-labelledby="indice-titulo">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="indice-titulo" className="text-xl font-bold text-gray-900">
          Riesgo de granizo{data ? ` para el ${formatDate(data.fecha_objetivo)}` : ' para mañana'}
        </h2>
        <span className="px-2 py-0.5 rounded border border-amber-400 bg-amber-50 text-amber-900 text-sm font-semibold">Experimental</span>
      </div>
      <p className="mt-1 mb-4 text-gray-600">Nivel relativo para la época, de noviembre a marzo. No es una probabilidad ni una alerta.</p>

      <div aria-live="polite">
        {!data && !failed && <Message>Buscando el pronóstico… Si el servidor estaba inactivo, puede tardar un par de minutos.</Message>}
        {failed && (
          <Message>
            <p>No se pudo consultar el índice.</p>
            <button onClick={load} className="mt-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-md">Reintentar</button>
          </Message>
        )}
        {data?.estado === 'sin_dato' && (
          <Message>
            Todavía no hay un pronóstico disponible para ese día, así que no mostramos un nivel. Suele publicarse después de la 1:05 h.
          </Message>
        )}
        {data?.estado === 'fuera_de_temporada' && (
          <Message>Fuera de la temporada evaluada. El índice solo se calcula de noviembre a marzo.</Message>
        )}
      </div>

      {ready && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ul className="space-y-3">
              {data.zonas.map((zone) => <ZoneCard key={zone.id} zone={zone} />)}
            </ul>
            <div>
              <div className="h-80 lg:h-[26rem] rounded-lg overflow-hidden relative z-0">
                <MapContainer bounds={Object.values(POINTS)} boundsOptions={{ padding: [30, 30] }} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  {data.zonas.map((zone) => (
                    <CircleMarker
                      key={zone.id}
                      center={POINTS[zone.id]}
                      radius={11}
                      pathOptions={{ color: '#ffffff', weight: 2, fillColor: LEVELS[zone.nivel].color, fillOpacity: 1 }}
                    >
                      <Tooltip>{zone.nombre}: {LEVELS[zone.nivel].label}</Tooltip>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
              <p className="mt-2 text-sm text-gray-600">Los puntos marcan dónde se lee el pronóstico de cada zona, no su límite.</p>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-md border border-amber-300 bg-amber-50 text-amber-900">
            <p><strong>Un nivel bajo no significa que no haya riesgo:</strong> en la evaluación, 8 de los 45 granizos cayeron en días de nivel bajo.</p>
            <p className="mt-1">Para alertas oficiales, consultá al Servicio Meteorológico Nacional y a Defensa Civil.</p>
          </div>

          <details className="mt-4 text-gray-700">
            <summary className="cursor-pointer font-semibold">Qué significa cada nivel</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-300">
                    <th scope="col" className="py-2 pr-4">Nivel</th>
                    <th scope="col" className="py-2 pr-4">Lluvia pronosticada</th>
                    <th scope="col" className="py-2">Días con granizo reportado</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(LEVELS).map((level) => (
                    <tr key={level.label} className="border-b border-gray-200">
                      <th scope="row" className="py-2 pr-4 font-semibold">{level.label}</th>
                      <td className="py-2 pr-4">{level.rain}</td>
                      <td className="py-2">{level.frequency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm">
              Medido de noviembre a marzo entre enero de 2025 y marzo de 2026, con granizos que salieron en las noticias. El nivel usa la
              lluvia de 9 a 21 h del pronóstico GEFS de NOAA, emitido a las 21 h del día anterior a esta consulta.
            </p>
          </details>
        </>
      )}
    </section>
  );
};

export default RiskIndexPanel;
