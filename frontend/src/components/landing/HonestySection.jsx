import React from 'react';
import Section from './Section';

// Notebooks 14, 15 y 16. Todos los valores son de noviembre a marzo.
const RESULTS = [
  { pregunta: 'Con el clima del mismo día', periodo: '2025–2026', casos: 45, lluvia: '0,742', completo: '0,836', veredicto: 'Sí, mejora', confirmado: true },
  { pregunta: 'Con el pronóstico del día anterior', periodo: '2012–2019', casos: 29, lluvia: '0,825', completo: '0,843', veredicto: 'No demostrado', confirmado: false },
  { pregunta: 'Con el pronóstico del día anterior', periodo: '2025–2026', casos: 45, lluvia: '0,825', completo: '0,843', veredicto: 'No demostrado', confirmado: false },
];

const SABEMOS = [
  'El pronóstico del día anterior distingue los días de granizo mejor que el azar, en dos períodos separados.',
  'La mayor parte de esa señal está en un solo dato: cuánta lluvia pronostica NOAA.',
  'Con el clima del mismo día, las variables de tormenta suman información que la lluvia sola no tiene.',
];

const NO_SABEMOS = [
  'Cuántos granizos faltan en el registro: un día sin noticia no es un día sin granizo.',
  'Si las variables de tormenta ayudan a anticipar. Hasta ahora no pudimos demostrarlo.',
  'Cómo le va al índice con días que nadie vio. Desde el 31/12/2026 guardamos cada uno antes de saber qué pasa, para medirlo al final de la temporada.',
];

const List = ({ title, items }) => (
  <div>
    <h3 className="serif text-2xl">{title}</h3>
    <ul className="mt-4 space-y-3" style={{ color: 'var(--ink-2)' }}>
      {items.map((t) => <li key={t} className="border-t rule pt-3">{t}</li>)}
    </ul>
  </div>
);

function HonestySection() {
  return (
    <Section id="honestidad" number="06" kicker="Qué sabemos y qué no" title="Hay señal un día antes. No alcanza para dar alertas.">
      <div className="grid md:grid-cols-12 gap-10">
        <div className="md:col-span-8 md:col-start-4 space-y-5" style={{ color: 'var(--ink-2)' }}>
          <p>
            La vara es la lluvia sola: si un modelo más complejo no le gana, no vale la pena. Medimos con qué frecuencia
            cada opción le da más riesgo a un día con granizo que a uno sin granizo. 0,5 es el azar y 1 es perfecto.
          </p>
        </div>
      </div>

      <div className="mt-10 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <caption className="sr-only">Lluvia sola contra lluvia más variables de tormenta, de noviembre a marzo</caption>
          <thead className="text-sm" style={{ color: 'var(--muted)' }}>
            <tr>
              <th scope="col" className="py-3 pr-4 font-normal">¿Mejoran las variables de tormenta?</th>
              <th scope="col" className="py-3 pr-4 font-normal">Período</th>
              <th scope="col" className="py-3 pr-4 font-normal">Granizos</th>
              <th scope="col" className="py-3 pr-4 font-normal">Lluvia sola</th>
              <th scope="col" className="py-3 pr-4 font-normal">Con tormenta</th>
              <th scope="col" className="py-3 font-normal">Resultado</th>
            </tr>
          </thead>
          <tbody>
            {RESULTS.map((r) => (
              <tr key={r.pregunta + r.periodo} className="border-t rule align-top">
                <th scope="row" className="py-4 pr-4 font-medium">{r.pregunta}</th>
                <td className="py-4 pr-4 mono">{r.periodo}</td>
                <td className="py-4 pr-4 mono">{r.casos}</td>
                <td className="py-4 pr-4 mono">{r.lluvia}</td>
                <td className="py-4 pr-4 mono">{r.completo}</td>
                <td className="py-4" style={{ color: r.confirmado ? 'var(--data)' : 'var(--accent)' }}>{r.veredicto}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm max-w-3xl" style={{ color: 'var(--ink-2)' }}>
        Por eso el índice usa solo la lluvia. En la práctica, para encontrar 7 de cada 10 granizos habría que marcar cerca de
        1 de cada 5 días, y unas 84 de cada 100 marcas no tendrían granizo reportado.
      </p>

      <div className="mt-14 grid md:grid-cols-2 gap-12">
        <List title="Lo que sabemos" items={SABEMOS} />
        <List title="Lo que no sabemos" items={NO_SABEMOS} />
      </div>

      <details className="mt-14 border-t border-b rule py-5" style={{ color: 'var(--ink-2)' }}>
        <summary className="cursor-pointer font-medium" style={{ color: 'var(--ink)' }}>Qué pasó con el modelo anterior, V3</summary>
        <div className="mt-4 space-y-3 max-w-3xl">
          <p>
            Era una red que combinaba datos de superficie con imágenes satelitales. En su prueba, V3.0 detectó 7 de 10 granizos y
            1 de cada 5 avisos fue correcto. V3.1, con la configuración publicada, no detectó ninguno de los 10.
          </p>
          <p>
            Además, la prueba se había usado para ajustar los dos modelos, y un mismo día podía estar en el entrenamiento y en la
            prueba. Esos números no son confiables, así que dejamos de mostrar V3.1 al público y empezamos de nuevo.
          </p>
        </div>
      </details>

      <p className="mt-8 text-sm" style={{ color: 'var(--muted)' }}>
        El código, los protocolos y los resultados completos, con sus márgenes de error, están en los{' '}
        <a className="link" href="https://github.com/Nahuelito22/Nimbus-AI/tree/main/notebooks" target="_blank" rel="noopener noreferrer">notebooks 12 a 16</a>.
      </p>
    </Section>
  );
}

export default HonestySection;
