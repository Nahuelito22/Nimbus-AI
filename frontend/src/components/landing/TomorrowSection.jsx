import React from 'react';
import Section from './Section';
import { LEVELS, MESSAGES, formatDate, formatRain, useRiskIndex } from '../../utils/riskIndex';

function TomorrowSection() {
  const { data, status, reload } = useRiskIndex();

  return (
    <Section id="manana" number="01" kicker="Mañana"
      title={data ? `Riesgo de granizo para el ${formatDate(data.fecha_objetivo)}.` : 'Riesgo de granizo para mañana.'}>
      <div aria-live="polite">
        {status !== 'ok' && (
          <div className="border-t border-b rule py-6" style={{ color: 'var(--ink-2)' }}>
            <p>{MESSAGES[status]}</p>
            {status === 'error' && <button onClick={reload} className="link mt-3">Reintentar</button>}
          </div>
        )}
      </div>

      {status === 'ok' && (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6">
          {data.zonas.map((zone) => (
            <li key={zone.id} className="border-t rule pt-4 pb-8">
              <h3 className="font-medium">{zone.nombre}</h3>
              <p className="serif text-4xl mt-3 flex items-center gap-3">
                <span aria-hidden="true" className="inline-block w-4 h-4 rounded-full" style={{ background: LEVELS[zone.nivel].color }} />
                {LEVELS[zone.nivel].label}
              </p>
              <p className="text-sm mt-3" style={{ color: 'var(--ink-2)' }}>
                {formatRain(zone.lluvia_mm)} mm de lluvia pronosticados de 9 a 21 h
              </p>
              {zone.nota && <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{zone.nota}</p>}
            </li>
          ))}
        </ul>
      )}

      {data?.hoy && (
        <p className="border-t rule pt-4" style={{ color: 'var(--ink-2)' }}>
          <strong className="font-medium" style={{ color: 'var(--ink)' }}>Para hoy, {formatDate(data.hoy.fecha)}:</strong>{' '}
          {data.hoy.zonas.map((zone) => `${zone.nombre}, ${LEVELS[zone.nivel].label.toLowerCase()}`).join('; ')}. Es el nivel que se calculó ayer.
        </p>
      )}

      <div className="mt-8 grid md:grid-cols-12 gap-10">
        <div className="md:col-span-7 space-y-3" style={{ color: 'var(--ink-2)' }}>
          <p>
            <strong className="font-medium" style={{ color: 'var(--ink)' }}>Es un índice experimental, no una alerta.</strong>{' '}
            Un nivel bajo no significa que no haya riesgo: en la evaluación, 8 de los 45 granizos cayeron en días de nivel bajo.
          </p>
          <p>Para alertas oficiales, consultá al Servicio Meteorológico Nacional y a Defensa Civil.</p>
        </div>
        <div className="md:col-span-5 text-sm">
          <p className="font-medium mb-2">Días con granizo reportado, según el nivel</p>
          <dl>
          {Object.values(LEVELS).map((level) => (
            <div key={level.label} className="flex justify-between gap-4 border-t rule py-2">
              <dt>{level.label} <span style={{ color: 'var(--muted)' }}>({level.rain})</span></dt>
              <dd className="mono whitespace-nowrap">{level.frequency}</dd>
            </div>
          ))}
          </dl>
        </div>
      </div>
    </Section>
  );
}

export default TomorrowSection;
