import React, { useCallback, useEffect, useState } from 'react';
import { getAllUsers } from '../api/admin';
import { useAuth } from '../context/AuthContext';
import DiskUsageMonitor from '../components/DiskUsageMonitor';
import ServiceStatusDashboard from '../components/ServiceStatusDashboard';
import IndexLogStatus from '../components/admin/IndexLogStatus';
import KeepAliveManager from '../components/admin/KeepAliveManager';
import UserDialog from '../components/admin/UserDialog';
import { ROLE_LABELS, isPendingRequest } from '../utils/roles';

const STATUS = {
  suspended: { label: 'Suspendida', style: 'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-100' },
  unverified: { label: 'Correo sin verificar', style: 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100' },
  pending: { label: 'Espera aprobación', style: 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-100' },
  active: { label: 'Activa', style: 'bg-green-100 dark:bg-green-950 text-green-900 dark:text-green-100' },
};

const statusOf = (user) => {
  if (user.is_suspended) return 'suspended';
  if (!user.is_verified) return 'unverified';
  return isPendingRequest(user) ? 'pending' : 'active';
};

const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const UserRow = ({ user, onOpen }) => {
  const status = STATUS[statusOf(user)];
  return (
    <li className="py-3 border-b border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold break-words">{user.name}</p>
        <p className="text-sm text-gray-600 dark:text-gray-300 break-all">{user.email}</p>
      </div>
      <p className="text-sm sm:w-36">{ROLE_LABELS[user.role] ?? user.role}</p>
      <p className="sm:w-44"><span className={`px-2 py-0.5 rounded text-sm font-medium ${status.style}`}>{status.label}</span></p>
      <button onClick={() => onOpen(user)} aria-label={`Administrar a ${user.name}`} className="ml-auto border border-gray-300 dark:border-gray-600 px-3 py-1.5 rounded-md font-semibold hover:bg-gray-50 dark:hover:bg-gray-700">
        {isPendingRequest(user) ? 'Revisar' : 'Administrar'}
      </button>
    </li>
  );
};

function AdminPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setError('');
    getAllUsers().then(setUsers).catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const handleDone = (text) => {
    setSelected(null);
    setMessage(text);
    load();
  };

  const all = users ?? [];
  const count = (status) => all.filter((user) => statusOf(user) === status).length;
  const filters = [['all', `Todas (${all.length})`], ...Object.entries(STATUS).map(([key, { label }]) => [key, `${label} (${count(key)})`])];
  const visible = all
    .filter((user) => filter === 'all' || statusOf(user) === filter)
    .filter((user) => normalize(`${user.name} ${user.email}`).includes(normalize(search.trim())))
    .sort((a, b) => (statusOf(b) === 'pending') - (statusOf(a) === 'pending') || a.name.localeCompare(b.name, 'es'));

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-bold">Administración</h1>

      <section className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Cuentas</h2>
        <div className="flex flex-wrap gap-3 mb-4">
          <input
            type="search"
            aria-label="Buscar por nombre o email"
            placeholder="Buscar por nombre o email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[14rem] px-3 py-2 border rounded-md dark:border-gray-600"
          />
          <select aria-label="Mostrar cuentas según su estado" value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border rounded-md dark:border-gray-600">
            {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        {message && <p role="status" className="mb-3 p-3 rounded-md bg-green-50 dark:bg-green-950/50 text-green-900 dark:text-green-100">{message}</p>}
        {error && (
          <p role="alert" className="mb-3 p-3 rounded-md bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-100">
            {error} <button onClick={load} className="underline font-semibold">Reintentar</button>
          </p>
        )}
        {!users && !error && <p role="status">Cargando cuentas…</p>}
        {users && (visible.length
          ? <ul className="border-t border-gray-200 dark:border-gray-700">{visible.map((user) => <UserRow key={user.id} user={user} onOpen={setSelected} />)}</ul>
          : <p>No hay cuentas que coincidan.</p>)}
      </section>

      <IndexLogStatus />
      <ServiceStatusDashboard />
      <DiskUsageMonitor />
      {currentUser?.role === 'superadmin' && <KeepAliveManager />}

      {selected && <UserDialog key={selected.id} user={selected} currentUser={currentUser} onClose={() => setSelected(null)} onDone={handleDone} />}
    </div>
  );
}

export default AdminPage;
