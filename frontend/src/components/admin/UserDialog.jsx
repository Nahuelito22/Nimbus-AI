import React, { useState } from 'react';
import Dialog from '../Dialog';
import { approveUser, changeUserRole, rejectUser, suspendUser, unbanUser } from '../../api/admin';
import { ROLE_LABELS, isPendingRequest } from '../../utils/roles';

const FIELDS = {
  license_number: 'Matrícula',
  workplace: 'Lugar de trabajo',
  linkedin_profile: 'LinkedIn',
  institution: 'Institución',
  employee_id: 'Legajo',
  institutional_email: 'Correo institucional',
  organization: 'Organización',
  github_profile: 'GitHub',
  interest_description: 'Motivo',
};

// El enlace lo escribe quien se registra: solo se vuelve clicable si es una dirección web.
const Value = ({ children }) => (/^https?:\/\//i.test(children)
  ? <a href={children} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{children}</a>
  : children);

const BUTTON = 'px-4 py-2 rounded-md font-semibold disabled:opacity-50';
const PLAIN = `${BUTTON} border border-gray-300 dark:border-gray-600`;
const PRIMARY = `${BUTTON} bg-blue-600 hover:bg-blue-700 text-white`;
const DANGER = `${BUTTON} bg-red-600 hover:bg-red-700 text-white`;

const CONFIRM = {
  reject: { text: 'La cuenta pasa a ser de usuario común y conserva el acceso al tablero.', button: 'Rechazar solicitud' },
  suspend: { text: 'La sesión se corta ahora y no podrá volver a entrar hasta que quites la suspensión.', button: 'Suspender cuenta' },
};

const UserDialog = ({ user, currentUser, onClose, onDone }) => {
  const [role, setRole] = useState(user.role);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isSelf = currentUser.id === user.id;
  const isAdmin = ['admin', 'superadmin'].includes(user.role);
  const blocked = isSelf ? 'Es tu cuenta: tus datos se cambian desde "Mi cuenta".'
    : isAdmin && currentUser.role !== 'superadmin' ? 'Solo un superadministrador puede modificar a otro administrador.' : null;

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      const data = await action();
      onDone(data.msg || 'Listo.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setConfirming(null);
    }
  };

  // El rol actual siempre está en la lista, aunque ya no se ofrezca para cuentas nuevas
  const roles = [...new Set([user.role, 'user', 'meteorologo', ...(currentUser.role === 'superadmin' ? ['admin'] : [])])];
  const details = Object.entries(FIELDS).filter(([key]) => user[key]);
  const actions = { reject: () => rejectUser(user.id), suspend: () => suspendUser(user.id) };

  return (
    <Dialog title={user.name} onClose={onClose}>
      <dl className="text-sm border-t border-gray-200 dark:border-gray-700">
        {[['Email', user.email], ['Tipo de cuenta', ROLE_LABELS[user.role] ?? user.role], ...details.map(([key, label]) => [label, user[key]])].map(([label, value]) => (
          <div key={label} className="py-2 border-b border-gray-200 dark:border-gray-700 sm:flex sm:justify-between sm:gap-6">
            <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
            <dd className="font-medium break-words min-w-0"><Value>{value}</Value></dd>
          </div>
        ))}
      </dl>
      {isPendingRequest(user) && details.length === 0 && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">No completó datos profesionales.</p>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {blocked ? (
        <p className="mt-4 text-gray-700 dark:text-gray-200">{blocked}</p>
      ) : confirming ? (
        <div className="mt-4 p-4 rounded-md border border-red-300 dark:border-red-700">
          <p>{CONFIRM[confirming].text}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button disabled={busy} onClick={() => run(actions[confirming])} className={DANGER}>{CONFIRM[confirming].button}</button>
            <button disabled={busy} onClick={() => setConfirming(null)} className={PLAIN}>Cancelar</button>
          </div>
        </div>
      ) : (
        <>
          {isPendingRequest(user) && (
            <div className="mt-4 flex flex-wrap gap-3">
              <button disabled={busy} onClick={() => run(() => approveUser(user.id))} className={PRIMARY}>Aprobar solicitud</button>
              <button disabled={busy} onClick={() => setConfirming('reject')} className={PLAIN}>Rechazar</button>
            </div>
          )}
          <form
            onSubmit={(e) => { e.preventDefault(); run(() => changeUserRole(user.id, role)); }}
            className="mt-5"
          >
            <label htmlFor="user-role" className="block mb-2 font-semibold">Cambiar el tipo de cuenta</label>
            <div className="flex flex-wrap gap-3">
              <select id="user-role" value={role} onChange={(e) => setRole(e.target.value)} className="flex-1 min-w-[10rem] px-3 py-2 border rounded-md dark:border-gray-600">
                {roles.map((value) => <option key={value} value={value}>{ROLE_LABELS[value] ?? value}</option>)}
              </select>
              <button type="submit" disabled={busy || role === user.role} className={PRIMARY}>Guardar</button>
            </div>
          </form>
          <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
            {user.is_suspended
              ? <button disabled={busy} onClick={() => run(() => unbanUser(user.id))} className={PRIMARY}>Quitar suspensión</button>
              : <button disabled={busy} onClick={() => setConfirming('suspend')} className={`${BUTTON} border border-red-600 text-red-700 dark:border-red-500 dark:text-red-300`}>Suspender cuenta</button>}
          </div>
        </>
      )}
    </Dialog>
  );
};

export default UserDialog;
