import React from 'react';
import { CITIES, HEIGHT, PROVINCE, WIDTH } from './satelliteOverlay';

export const SATELLITE_RATIO = WIDTH / HEIGHT;

const timeFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Mendoza',
});

export const SatelliteTime = ({ iso }) => (iso
  ? <p className="text-sm text-gray-700 dark:text-gray-200">Imagen tomada el <strong><time dateTime={iso}>{timeFormat.format(new Date(iso))}</time></strong>, hora de Mendoza.</p>
  : null);

/** Imagen satelital con el contorno de la provincia y las ciudades encima. */
const SatelliteImage = ({ src, alt }) => (
  <div className="relative w-full" style={{ aspectRatio: SATELLITE_RATIO }}>
    <img src={src} alt={alt} className="absolute inset-0 w-full h-full" />
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
      <g fill="none" strokeLinejoin="round">
        <path d={PROVINCE} stroke="#ffffff" strokeWidth="6" opacity="0.8" />
        <path d={PROVINCE} stroke="#111827" strokeWidth="2.5" />
      </g>
      {CITIES.map(({ name, x, y }) => (
        <g key={name}>
          <circle cx={x} cy={y} r="8" fill="#111827" stroke="#ffffff" strokeWidth="3" />
          <text x={x + 16} y={y + 10} fontSize="30" fontWeight="600" fill="#111827" stroke="#ffffff" strokeWidth="6" paintOrder="stroke">{name}</text>
        </g>
      ))}
    </svg>
  </div>
);

export default SatelliteImage;
