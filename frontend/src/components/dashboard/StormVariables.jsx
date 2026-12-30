import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useTheme } from '../../context/ThemeContext';

const CHART_COLORS = {
  light: { series: '#2a78d6', grid: '#e5e7eb', text: '#4b5563', axis: '#9ca3af', hover: '#f3f4f6' },
  dark: { series: '#3987e5', grid: '#374151', text: '#d1d5db', axis: '#6b7280', hover: '#374151' },
};

const VARIABLES = [
  { key: 'lluvia', label: 'Lluvia', unit: 'mm', digits: 1, bars: true, help: 'Acumulada en cada hora' },
  { key: 'cape', label: 'CAPE', unit: 'J/kg', digits: 0, help: 'Energía disponible para que el aire suba' },
  { key: 'cortante', label: 'Cortante 10 m – 500 hPa', unit: 'm/s', digits: 1, help: 'Cambio del viento con la altura' },
  { key: 'isoterma_0', label: 'Isoterma de 0 °C', unit: 'm', digits: 0, free: true, help: 'Altura a la que se congela el agua' },
];

const NOW = [
  { key: 'temperatura', label: 'Temperatura', unit: '°C', digits: 0 },
  { key: 'humedad', label: 'Humedad', unit: '%', digits: 0 },
  { key: 'viento', label: 'Viento', unit: 'm/s', digits: 1 },
  { key: 'lifted_index', label: 'Lifted Index', unit: 'K', digits: 1 },
  { key: 'inhibicion', label: 'Inhibición (CIN)', unit: 'J/kg', digits: 0 },
];

const number = (value, digits) => (value == null ? '—' : value.toLocaleString('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits }));

// Las horas llegan en hora de Mendoza y se muestran así, sin pasar por la zona horaria del navegador.
const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const formatHour = (iso) => {
  const [date, hour] = iso.split('T');
  return `${DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${hour.slice(0, 2)} h`;
};

const ChartTooltip = ({ active, payload, variable }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-300 dark:border-gray-600 rounded px-3 py-2 text-sm shadow">
      <p className="text-gray-600 dark:text-gray-300">{formatHour(row.hora)}</p>
      <p className="font-semibold">{number(row[variable.key], variable.digits)} {variable.unit}</p>
    </div>
  );
};

const VariableChart = ({ hours, variable }) => {
  const colors = CHART_COLORS[useTheme().theme];
  const values = hours.map((h) => h[variable.key]).filter((v) => v != null);
  const max = values.length ? Math.max(...values) : null;
  const Chart = variable.bars ? BarChart : LineChart;
  return (
    <figure className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg min-w-0">
      <figcaption className="mb-3">
        <div className="flex flex-wrap justify-between gap-x-3">
          <h3 className="font-semibold">{variable.label} <span className="font-normal text-gray-600 dark:text-gray-300">({variable.unit})</span></h3>
          <span className="text-sm text-gray-700 dark:text-gray-200">Máx. {number(max, variable.digits)}</span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300">{variable.help}</p>
      </figcaption>
      <ResponsiveContainer width="100%" height={150}>
        <Chart data={hours} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={colors.grid} vertical={false} />
          <XAxis dataKey="hora" tickFormatter={formatHour} interval={11} tick={{ fontSize: 12, fill: colors.text }} tickLine={false} axisLine={{ stroke: colors.axis }} />
          <YAxis
            width={48}
            tick={{ fontSize: 12, fill: colors.text }}
            tickLine={false}
            axisLine={false}
            tickCount={4}
            tickFormatter={(v) => v.toLocaleString('es-AR')}
            domain={variable.free ? ['auto', 'auto'] : [0, 'auto']}
          />
          <Tooltip content={<ChartTooltip variable={variable} />} cursor={variable.bars ? { fill: colors.hover } : { stroke: colors.axis }} />
          {variable.bars
            ? <Bar dataKey={variable.key} fill={colors.series} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            : <Line dataKey={variable.key} stroke={colors.series} strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />}
        </Chart>
      </ResponsiveContainer>
    </figure>
  );
};

const StormVariables = ({ hours }) => {
  const [showTable, setShowTable] = useState(false);
  const columns = [...VARIABLES, ...NOW];

  return (
    <>
      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {NOW.map(({ key, label, unit, digits }) => (
          <div key={key} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <dt className="text-sm text-gray-600 dark:text-gray-300">{label}</dt>
            <dd className="text-xl font-semibold">{number(hours[0]?.[key], digits)} <span className="text-sm font-normal text-gray-600 dark:text-gray-300">{unit}</span></dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {VARIABLES.map((variable) => <VariableChart key={variable.key} hours={hours} variable={variable} />)}
      </div>

      <button type="button" onClick={() => setShowTable(!showTable)} aria-expanded={showTable} className="mt-4 px-4 py-2 border border-gray-400 dark:border-gray-500 rounded-md bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700">
        {showTable ? 'Ocultar tabla' : 'Ver los datos en tabla'}
      </button>
      {showTable && (
        <div className="mt-4 overflow-auto max-h-96 border border-gray-200 dark:border-gray-700 rounded-lg" tabIndex={0} role="region" aria-label="Variables por hora">
          <table className="w-full text-sm text-right whitespace-nowrap">
            <thead className="sticky top-0 bg-gray-100 dark:bg-gray-700">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">Hora</th>
                {columns.map((c) => <th key={c.key} scope="col" className="px-3 py-2">{c.label} ({c.unit})</th>)}
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.hora} className="border-t border-gray-200 dark:border-gray-700">
                  <th scope="row" className="px-3 py-1.5 text-left font-medium">{formatHour(h.hora)}</th>
                  {columns.map((c) => <td key={c.key} className="px-3 py-1.5 tabular-nums">{number(h[c.key], c.digits)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default StormVariables;
