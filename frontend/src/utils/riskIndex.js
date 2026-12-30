import { useCallback, useEffect, useState } from 'react';
import { getRiskIndex } from '../api/riskIndex';

// Frecuencias de la evaluación 2025-2026 (tools/niveles_indice.py). "Bajo" no va en verde: no es "sin riesgo".
export const LEVELS = {
  bajo: { label: 'Bajo', color: '#64748b', badge: 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 border-slate-400 dark:border-slate-500', rain: 'hasta 0,1 mm', frequency: '1 de cada 80' },
  medio: { label: 'Medio', color: '#d97706', badge: 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-100 border-amber-500 dark:border-amber-600', rain: 'más de 0,1 y hasta 1 mm', frequency: '1 de cada 11' },
  alto: { label: 'Alto', color: '#b91c1c', badge: 'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-100 border-red-600 dark:border-red-500', rain: 'más de 1 mm', frequency: '1 de cada 5' },
};

export const MESSAGES = {
  cargando: 'Buscando el pronóstico… Si el servidor estaba inactivo, puede tardar un par de minutos.',
  error: 'No se pudo consultar el índice.',
  sin_dato: 'Todavía no hay un pronóstico disponible para ese día, así que no mostramos un nivel. Suele publicarse después de la 1:05 h.',
  fuera_de_temporada: 'Fuera de la temporada evaluada. El índice solo se calcula de noviembre a marzo.',
};

export const formatDate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day)
    .toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
};

export const formatRain = (mm) => mm.toLocaleString('es-AR', { maximumFractionDigits: 2 });

/** { data, status, reload }; status: cargando, error, ok, sin_dato o fuera_de_temporada. */
export const useRiskIndex = () => {
  const [state, setState] = useState({ data: null, status: 'cargando' });

  const reload = useCallback(() => {
    setState({ data: null, status: 'cargando' });
    getRiskIndex()
      .then((data) => setState({ data, status: data.estado }))
      .catch((err) => {
        console.error('Error al obtener el índice de riesgo:', err);
        setState({ data: null, status: 'error' });
      });
  }, []);

  useEffect(reload, [reload]);

  return { ...state, reload };
};
