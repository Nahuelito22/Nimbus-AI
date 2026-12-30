import React, { useCallback, useEffect, useState } from 'react';
import PasswordInput from '../components/PasswordInput';
import { changePassword, deleteAccount, getAccount, updateName } from '../api/account';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/roles';

const PROFESSIONAL_LABELS = {
  license_number: 'Matrícula',
  workplace: 'Lugar de trabajo',
  linkedin_profile: 'LinkedIn',
  institution: 'Institución',
  employee_id: 'Legajo',
  institutional_email: 'Correo institucional',
  organization: 'Organización',
  github_profile: 'GitHub',
  interest_description: 'Interés',
};

const INPUT = 'w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600';
const LABEL = 'block text-gray-700 dark:text-gray-200 mb-2';

const formatDay = (iso) => iso.split('-').reverse().join('/');

/** Estado de un formulario: evita envíos dobles y guarda el resultado para mostrarlo. */
const useAction = () => {
  const [state, setState] = useState({ busy: false, error: '', done: '' });
  const run = async (action) => {
    setState({ busy: true, error: '', done: '' });
    try {
      setState({ busy: false, error: '', done: await action() });
    } catch (err) {
      setState({ busy: false, error: err.message, done: '' });
    }
  };
  return [state, run];
};

const Card = ({ title, children }) => (
  <section className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
    <h2 className="text-xl font-bold mb-4">{title}</h2>
    {children}
  </section>
);

const Result = ({ state }) => (
  <>
    {state.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
    {state.done && <p role="status" className="text-sm text-green-700 dark:text-green-400">{state.done}</p>}
  </>
);

const Submit = ({ busy, children }) => (
  <button type="submit" disabled={busy} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-md disabled:bg-gray-400">
    {busy ? 'Guardando...' : children}
  </button>
);

const DataCard = ({ account }) => {
  const { token, applyToken } = useAuth();
  const [name, setName] = useState(account.name);
  const [state, run] = useAction();

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      const data = await updateName(token, name);
      applyToken(data.access_token);
      return data.msg;
    });
  };

  const rows = [
    ['Email', account.email],
    ['Tipo de cuenta', `${ROLE_LABELS[account.role] ?? account.role}${account.role_pending ? ' (sin aprobar)' : ''}`],
    ...(account.created_at ? [['Cuenta creada', formatDay(account.created_at)]] : []),
    ...Object.entries(account.professional).map(([key, value]) => [PROFESSIONAL_LABELS[key], value]),
  ];

  return (
    <Card title="Tus datos">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="name" className={LABEL}>Nombre</label>
          <input id="name" autoComplete="name" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} className={INPUT} />
        </div>
        <Result state={state} />
        <Submit busy={state.busy}>Guardar nombre</Submit>
      </form>
      <dl className="mt-6 border-t border-gray-200 dark:border-gray-700">
        {rows.map(([label, value]) => (
          <div key={label} className="py-2 border-b border-gray-200 dark:border-gray-700 sm:flex sm:justify-between sm:gap-6">
            <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
            <dd className="font-medium break-words min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};

const PasswordCard = ({ email }) => {
  const { token, applyToken } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [state, run] = useAction();

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      const data = await changePassword(token, current, next);
      applyToken(data.access_token);
      setCurrent('');
      setNext('');
      return data.msg;
    });
  };

  return (
    <Card title="Cambiar la contraseña">
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Para que el administrador de contraseñas sepa de qué cuenta es */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <div>
          <label htmlFor="current-password" className={LABEL}>Contraseña actual</label>
          <PasswordInput id="current-password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div>
          <label htmlFor="new-password" className={LABEL}>Contraseña nueva</label>
          <PasswordInput id="new-password" autoComplete="new-password" minLength={8} required aria-describedby="new-password-help" value={next} onChange={(e) => setNext(e.target.value)} />
          <p id="new-password-help" className="mt-1 text-sm text-gray-600 dark:text-gray-300">Al menos 8 caracteres.</p>
        </div>
        <Result state={state} />
        <Submit busy={state.busy}>Cambiar contraseña</Submit>
      </form>
    </Card>
  );
};

const DeleteCard = () => {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [state, run] = useAction();

  const handleSubmit = (event) => {
    event.preventDefault();
    run(async () => {
      await deleteAccount(token, password);
      // Recarga completa: con logout() la ruta protegida mandaría al ingreso antes de llegar a la portada
      localStorage.removeItem('authToken');
      window.location.replace('/');
      return '';
    });
  };

  return (
    <Card title="Borrar la cuenta">
      <p className="mb-4 text-gray-700 dark:text-gray-200">Se borran tu cuenta y todos los datos de esta página. No se puede deshacer.</p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="border border-red-600 text-red-700 dark:border-red-500 dark:text-red-300 font-semibold px-4 py-2 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40">
          Quiero borrar mi cuenta
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="delete-password" className={LABEL}>Escribí tu contraseña para confirmar</label>
            <PasswordInput id="delete-password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Result state={state} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={state.busy} className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-md disabled:bg-gray-400">
              {state.busy ? 'Borrando...' : 'Borrar para siempre'}
            </button>
            <button type="button" onClick={() => { setOpen(false); setPassword(''); }} className="border border-gray-300 dark:border-gray-600 font-semibold px-4 py-2 rounded-md">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Card>
  );
};

function AccountPage() {
  const { token } = useAuth();
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  // Solo la primera carga: al guardar cambia el token, pero los formularios no tienen que reiniciarse
  const [initialToken] = useState(token);

  const load = useCallback(() => {
    setError('');
    getAccount(initialToken).then(setAccount).catch((err) => setError(err.message));
  }, [initialToken]);

  useEffect(load, [load]);

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-bold">Mi cuenta</h1>
      {error && (
        <div role="alert" className="p-4 rounded-md border border-red-300 dark:border-red-700">
          <p>{error}</p>
          <button onClick={load} className="mt-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-md">Reintentar</button>
        </div>
      )}
      {!account && !error && <p role="status">Cargando tus datos…</p>}
      {account && (
        <>
          <DataCard account={account} />
          <PasswordCard email={account.email} />
          {account.role !== 'superadmin' && <DeleteCard />}
        </>
      )}
    </div>
  );
}

export default AccountPage;
