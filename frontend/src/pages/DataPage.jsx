import React, { useEffect, useMemo, useState } from 'react';

const ZIP = '/dataset/nimbus-granizo-mendoza-2000-2024.zip';
const YEARS = Array.from({ length: 25 }, (_, i) => String(2000 + i));
const PAGE_SIZE = 20;
const HAIL = { 0: 'Sin reporte', 1: 'Granizo', 2: 'Dudosa' };

// Orden de cada fila en dias.json (lo genera tools/build_datos_abiertos.py)
const [DATE, STATION, STATE] = [0, 1, 2];
const MEASURES = [
  { index: 3, label: 'Máx. (°C)', header: 'temperatura_max_c' },
  { index: 4, label: 'Mín. (°C)', header: 'temperatura_min_c' },
  { index: 5, label: 'Lluvia (mm)', header: 'lluvia_mm' },
  { index: 6, label: 'Ráfaga (km/h)', header: 'rafaga_max_kmh' },
];

const formatDate = (iso) => iso.split('-').reverse().join('/');
const formatNumber = (value) => (value == null ? '—' : value.toLocaleString('es-AR'));

const downloadCsv = (rows, stations) => {
  const header = ['fecha', 'estacion', 'granizo', 'etiqueta_dudosa', ...MEASURES.map((m) => m.header)];
  const lines = rows.map((row) => [
    row[DATE], stations[row[STATION]], row[STATE] === 2 ? '' : row[STATE], row[STATE] === 2 ? 1 : 0, ...MEASURES.map((m) => row[m.index] ?? ''),
  ].join(','));
  // La marca inicial hace que Excel lea bien las tildes
  const url = URL.createObjectURL(new Blob(['\ufeff', [header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nimbus-seleccion.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const selectClass = 'mt-1 block w-full px-3 py-2 border border-gray-400 dark:border-gray-500 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100';
const buttonClass = 'px-4 py-2 border border-gray-400 dark:border-gray-500 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:text-gray-500 dark:disabled:text-gray-400 disabled:hover:bg-white';

function DataPage() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState({ station: 'all', from: YEARS[0], to: YEARS.at(-1), hail: '1' });
  const [page, setPage] = useState(0);

  useEffect(() => {
    setFailed(false);
    fetch('/dataset/dias.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setData)
      .catch(() => setFailed(true));
  }, [attempt]);

  const setFilter = (name) => (e) => {
    setFilters({ ...filters, [name]: e.target.value });
    setPage(0);
  };

  const rows = useMemo(() => {
    if (!data) return [];
    const { station, from, to, hail } = filters;
    return data.filas.filter((row) => {
      const year = row[DATE].slice(0, 4);
      return year >= from && year <= to
        && (station === 'all' || row[STATION] === Number(station))
        && (hail === 'all' || row[STATE] === Number(hail));
    }).reverse();
  }, [data, filters]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        <section className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
          <h1 className="text-3xl font-bold">Datos abiertos</h1>
          <p className="mt-2 text-gray-700 dark:text-gray-200 max-w-3xl">
            Días con y sin granizo reportado en cinco estaciones de Mendoza entre 2000 y 2024, con temperatura, lluvia y viento.
            Es el conjunto de datos con el que trabaja Nimbus. Podés explorarlo acá o descargarlo completo.
          </p>
          <div className="mt-4 p-4 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100">
            <p><strong>Un día sin reporte no es un día sin granizo.</strong> Las etiquetas salen de noticias y de TuTiempo: solo sabemos cuándo alguien lo informó.</p>
            <p className="mt-1">Las etiquetas dudosas son días cuya fecha o lugar no pudimos confirmar. No conviene usarlas para entrenar ni evaluar modelos.</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <a href={ZIP} download className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700">Descargar todo (ZIP, 2 MB)</a>
            <span className="text-sm text-gray-600 dark:text-gray-300">CSV con todas las columnas y una guía para leerlas.</span>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-bold mb-4">Explorar</h2>
          {failed && (
            <div role="alert">
              <p className="text-red-700 dark:text-red-400">No se pudieron cargar los datos.</p>
              <button onClick={() => setAttempt(attempt + 1)} className={`mt-3 ${buttonClass}`}>Reintentar</button>
            </div>
          )}
          {!data && !failed && <p className="py-12 text-center text-gray-600 dark:text-gray-300">Cargando datos...</p>}
          {data && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="text-sm font-medium">Estación
                  <select value={filters.station} onChange={setFilter('station')} className={selectClass}>
                    <option value="all">Todas</option>
                    {data.estaciones.map((name, i) => <option key={name} value={i}>{name}</option>)}
                  </select>
                </label>
                <label className="text-sm font-medium">Días
                  <select value={filters.hail} onChange={setFilter('hail')} className={selectClass}>
                    <option value="1">Con granizo reportado</option>
                    <option value="0">Sin reporte</option>
                    <option value="2">Etiqueta dudosa</option>
                    <option value="all">Todos</option>
                  </select>
                </label>
                <label className="text-sm font-medium">Desde
                  <select value={filters.from} onChange={setFilter('from')} className={selectClass}>
                    {YEARS.map((y) => <option key={y} disabled={y > filters.to}>{y}</option>)}
                  </select>
                </label>
                <label className="text-sm font-medium">Hasta
                  <select value={filters.to} onChange={setFilter('to')} className={selectClass}>
                    {YEARS.map((y) => <option key={y} disabled={y < filters.from}>{y}</option>)}
                  </select>
                </label>
              </div>

              <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-3">
                <p role="status"><strong>{formatNumber(rows.length)}</strong> {rows.length === 1 ? 'fila' : 'filas'}, una por día y estación</p>
                <button onClick={() => downloadCsv(rows, data.estaciones)} disabled={!rows.length} className={buttonClass}>Descargar esta selección (CSV)</button>
              </div>

              <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg" tabIndex={0} role="region" aria-label="Días seleccionados">
                <table className="w-full text-sm whitespace-nowrap">
                  <thead className="bg-gray-100 dark:bg-gray-700 text-left">
                    <tr>
                      <th scope="col" className="px-3 py-2">Fecha</th>
                      <th scope="col" className="px-3 py-2">Estación</th>
                      <th scope="col" className="px-3 py-2">Granizo</th>
                      {MEASURES.map((m) => <th key={m.index} scope="col" className="px-3 py-2 text-right">{m.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr key={row[DATE] + row[STATION]} className="border-t border-gray-200 dark:border-gray-700">
                        <th scope="row" className="px-3 py-2 text-left font-medium">{formatDate(row[DATE])}</th>
                        <td className="px-3 py-2">{data.estaciones[row[STATION]]}</td>
                        <td className={`px-3 py-2 ${row[STATE] === 1 ? 'font-semibold' : 'text-gray-600 dark:text-gray-300'}`}>{HAIL[row[STATE]]}</td>
                        {MEASURES.map((m) => <td key={m.index} className="px-3 py-2 text-right tabular-nums">{formatNumber(row[m.index])}</td>)}
                      </tr>
                    ))}
                    {!visible.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-gray-600 dark:text-gray-300">No hay días con esos filtros.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <button onClick={() => setPage(page - 1)} disabled={page === 0} className={buttonClass}>Anterior</button>
                <span className="text-sm text-gray-700 dark:text-gray-200">Página {formatNumber(page + 1)} de {formatNumber(pages)}</span>
                <button onClick={() => setPage(page + 1)} disabled={page + 1 >= pages} className={buttonClass}>Siguiente</button>
              </div>
            </>
          )}
          <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
            Temperatura, lluvia y viento: <a href="https://open-meteo.com" className="underline">Open-Meteo</a> (CC BY 4.0). Estaciones: NOAA.
            La lluvia cambia de fuente en 2017, así que los años anteriores y posteriores no son directamente comparables.
            El código y las correcciones de etiquetas están en <a href="https://github.com/Nahuelito22/Nimbus-AI" className="underline">GitHub</a>.
          </p>
        </section>
      </div>
    </div>
  );
}

export default DataPage;
