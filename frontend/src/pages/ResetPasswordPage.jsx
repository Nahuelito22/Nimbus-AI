import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput';
import { resetPassword } from '../api/auth';
import { useAuth } from '../context/AuthContext';

function ResetPasswordPage() {
  const { logout } = useAuth();
  // El enlace del correo trae el token después de "#", para que no llegue a ningún servidor
  const [token] = useState(() => window.location.hash.slice(1));
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await resetPassword(token, password);
      logout(); // La sesión abierta con la contraseña anterior ya no vale
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const link = 'text-blue-600 dark:text-blue-400 hover:underline';

  return (
    <div className="flex justify-center items-center pt-10">
      <section className="max-w-md w-full bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 p-8 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Elegir otra contraseña</h2>
        {done ? (
          <p role="status" className="text-center">
            Listo, tu contraseña cambió. <Link to="/login" className={link}>Iniciar sesión</Link>
          </p>
        ) : !token ? (
          <p role="alert" className="text-center">
            Al enlace le falta una parte. Abrilo desde el correo o <Link to="/recuperar" className={link}>pedí uno nuevo</Link>.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="password">Contraseña nueva</label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              minLength={8}
              aria-describedby="password-help"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <p id="password-help" className="mt-1 mb-4 text-sm text-gray-600 dark:text-gray-300">Al menos 8 caracteres.</p>
            {error && (
              <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
                {error}{error.includes('enlace') && <> <Link to="/recuperar" className={link}>Pedir otro enlace</Link></>}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md transition disabled:bg-gray-400"
            >
              {saving ? 'Guardando...' : 'Guardar contraseña'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default ResetPasswordPage;
