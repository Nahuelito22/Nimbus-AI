import React from 'react';
import Section from './Section';

const STEPS = [
  {
    tag: 'Entrada',
    title: 'Pronóstico',
    body: 'Cada noche, NOAA publica el pronóstico global GEFS. Tomamos la lluvia prevista para mañana, de 9 a 21 h.',
  },
  {
    tag: 'Lugar',
    title: 'Cuatro zonas',
    body: 'Gran Mendoza y Valle de Uco, Este, San Rafael y General Alvear, y Malargüe: donde pudimos evaluarlo.',
  },
  {
    tag: 'Regla',
    title: 'Tres niveles',
    body: 'Bajo, medio o alto según cuánta lluvia es mucha para la época. Los cortes se fijaron sin mirar los granizos.',
  },
  {
    tag: 'Control',
    title: 'Registro',
    body: 'Cada índice queda guardado antes de saber qué pasó, para poder medir sus aciertos y errores.',
  },
];

const ROLES = ['Usuario general', 'Meteorólogo', 'Defensa Civil', 'Ciencia de datos'];

function HowItWorksSection() {
  return (
    <Section id="como-funciona" number="05" kicker="Cómo funciona" title="Una regla simple: nada más complejo demostró ganarle.">
      <ol className="grid sm:grid-cols-2 lg:grid-cols-4 border-t rule">
        {STEPS.map((s, i) => (
          <li key={s.title} className={`pt-5 pb-6 pr-6 ${i > 0 ? 'lg:border-l lg:pl-6 rule' : ''}`}>
            <p className="kicker">{s.tag}</p>
            <h3 className="serif text-2xl mt-2">{s.title}</h3>
            <p className="text-sm mt-3" style={{ color: 'var(--ink-2)' }}>{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-12 grid md:grid-cols-12 gap-6 items-baseline">
        <p className="kicker md:col-span-3">La plataforma</p>
        <div className="md:col-span-9">
          <p style={{ color: 'var(--ink-2)' }}>
            Una aplicación web con paneles según quién la usa: índice para mañana, imágenes satelitales,
            reportes en PDF y acceso al dataset.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <li key={r} className="mono text-xs px-2.5 py-1 border rule rounded-sm">{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

export default HowItWorksSection;
