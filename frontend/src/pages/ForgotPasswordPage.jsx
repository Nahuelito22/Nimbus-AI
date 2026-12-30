import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { requestPasswordReset } from '../api/auth';

function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSending(true);
    try {
      setMessage((await requestPasswordReset(email)).msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex justify-center items-center pt-10">
      <section className="max-w-md w-full bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 p-8 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-2 text-center">Recuperar tu contraseña</h2>
        <p className="mb-6 text-center text-gray-600 dark:text-gray-300">
          Escribí el email de tu cuenta y te enviamos un enlace para elegir otra.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            autoComplete="email"
            className="w-full px-3 py-2 mb-4 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
          {message && (
            <p role="status" className="mb-4 text-sm text-green-700 dark:text-green-400">
              {message} Vence en 30 minutos. Si no lo ves, revisá el correo no deseado.
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md transition disabled:bg-gray-400"
          >
            {sending ? 'Enviando...' : 'Enviar enlace'}
          </button>
        </form>
        <p className="mt-4 text-center">
          <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline">Volver a iniciar sesión</Link>
        </p>
      </section>
    </div>
  );
}

export default ForgotPasswordPage;
