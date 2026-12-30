import React from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LEVELS, MESSAGES, formatDate, formatRain, useRiskIndex } from '../../utils/riskIndex';

// Puntos donde se evaluó el índice, los mismos que usa src/services/indice_riesgo.py
const POINTS = {
  gran_mendoza: [-32.83, -68.78],
  este: [-33.08, -68.48],
  sur: [-34.58, -68.33],
  malargue: [-35.48, -69.58],
};

// Los puntos y un margen hacia el este: centra la provincia en vez de mostrar Chile
const BOUNDS = [...Object.values(POINTS), [-34, -67.2]];

const Message = ({ children }) => (
  <div className="p-4 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-200">{children}</div>
);

const ZoneCard = ({ zone }) => {
  const level = LEVELS[zone.nivel];
  return (
    <li className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100">{zone.nombre}</h4>
        <span className={`shrink-0 px-3 py-1 rounded-full border text-sm font-bold ${level.badge} dark:border-gray-600`}>{level.label}</span>
      </div>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Lluvia pronosticada de 9 a 21 h: {formatRain(zone.lluvia_mm)} mm</p>
      {zone.nota && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{zone.nota}</p>}
    </li>
  );
};

const TodaySummary = ({ today }) => (
  <div className="mb-4 p-4 rounded-md bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Para hoy, {formatDate(today.fecha)}</h3>
    <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
      {today.zonas.map((zone) => (
        <li key={zone.id} className="flex items-center gap-2">
          <span>{zone.nombre}</span>
          <span className={`px-2 py-0.5 rounded-full border text-sm font-bold ${LEVELS[zone.nivel].badge}`}>{LEVELS[zone.nivel].label}</span>
        </li>
      ))}
    </ul>
    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Es el nivel que se calculó ayer. No se actualiza con lo que pasa durante el día.</p>
  </div>
);

const RiskIndexPanel = () => {
  const { data, status, reload } = useRiskIndex();

  return (
    <section className="bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 p-4 sm:p-6 rounded-lg shadow-md" aria-labelledby="indice-titulo">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="indice-titulo" className="text-xl font-bold text-gray-900 dark:text-gray-100">
          Riesgo de granizo
        </h2>
        <span className="px-2 py-0.5 rounded border border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 text-sm font-semibold">Experimental</span>
      </div>
      <p className="mt-1 mb-4 text-gray-600 dark:text-gray-300">Nivel relativo para la época, de noviembre a marzo. No es una probabilidad ni una alerta.</p>

      {data?.hoy && <TodaySummary today={data.hoy} />}

      <h3 className="mb-3 text-lg font-semibold text-gray-900 dark:text-gray-100">Para mañana{data && `, ${formatDate(data.fecha_objetivo)}`}</h3>

      <div aria-live="polite">
        {status !== 'ok' && (
          <Message>
            <p>{MESSAGES[status]}</p>
            {status === 'error' && (
              <button onClick={reload} className="mt-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-md">Reintentar</button>
            )}
          </Message>
        )}
      </div>

      {status === 'ok' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6">
            <ul className="space-y-3">
              {data.zonas.map((zone) => <ZoneCard key={zone.id} zone={zone} />)}
            </ul>
            <div>
              <div className="h-96 lg:h-[26rem] rounded-lg overflow-hidden relative z-0">
                <MapContainer bounds={BOUNDS} boundsOptions={{ padding: [30, 30] }} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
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
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Los puntos marcan dónde se lee el pronóstico de cada zona, no su límite.</p>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100">
            <p><strong>Un nivel bajo no significa que no haya riesgo:</strong> en la evaluación, 8 de los 45 granizos cayeron en días de nivel bajo.</p>
            <p className="mt-1">Para alertas oficiales, consultá al Servicio Meteorológico Nacional y a Defensa Civil.</p>
          </div>

          <details className="mt-4 text-gray-700 dark:text-gray-200">
            <summary className="cursor-pointer font-semibold">Qué significa cada nivel</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-300 dark:border-gray-600">
                    <th scope="col" className="py-2 pr-4">Nivel</th>
                    <th scope="col" className="py-2 pr-4">Lluvia pronosticada</th>
                    <th scope="col" className="py-2">Días con granizo reportado</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(LEVELS).map((level) => (
                    <tr key={level.label} className="border-b border-gray-200 dark:border-gray-700">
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
