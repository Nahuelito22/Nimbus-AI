import React, { useCallback, useEffect, useState } from 'react';
import { getIndexLog } from '../../api/admin';

const formatDay = (iso) => iso.split('-').reverse().join('/');

/** Controla que el índice se guarde todos los días. No muestra niveles: la búsqueda de granizos se hace sin mirarlos. */
const IndexLogStatus = () => {
  const [log, setLog] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    getIndexLog().then(setLog).catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  return (
    <section className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold">Registro diario del índice</h2>
      <p className="mt-1 mb-4 text-sm text-gray-600 dark:text-gray-300">
        Los días sin registro no se pueden completar después. Acá no se muestran los niveles, para no influir en la búsqueda de granizos de la evaluación.
      </p>
      {error && <p role="alert" className="text-red-600 dark:text-red-400">{error} <button onClick={load} className="underline font-semibold">Reintentar</button></p>}
      {!log && !error && <p role="status">Cargando…</p>}
      {log && (
        <ul className="space-y-1">
          <li>
            <strong>Mañana:</strong>{' '}
            {!log.manana_en_temporada ? 'fuera de temporada' : log.manana_registrado ? 'registrado' : 'todavía sin registrar; el servidor lo intenta cada hora'}
          </li>
          {log.desde && (
            <>
              <li><strong>Desde el {formatDay(log.desde)}:</strong> {log.registrados} de {log.dias} días registrados</li>
              <li><strong>Días que faltan:</strong> {log.faltantes.length ? log.faltantes.map(formatDay).join(', ') : 'ninguno'}</li>
            </>
          )}
        </ul>
      )}
    </section>
  );
};

export default IndexLogStatus;
