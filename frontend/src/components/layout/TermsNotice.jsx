import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Al cambiar los Términos o la Privacidad, actualizar este valor y la fecha de la página: el aviso vuelve a aparecer.
const TERMS_VERSION = '2026-12-30-mi-cuenta';
const STORAGE_KEY = 'nimbusTermsNotice';

const TermsNotice = () => {
  const { user } = useAuth();
  const [seen, setSeen] = useState(() => localStorage.getItem(STORAGE_KEY) === TERMS_VERSION);

  if (!user || seen) return null;

  const handleClose = () => {
    localStorage.setItem(STORAGE_KEY, TERMS_VERSION);
    setSeen(true);
  };

  return (
    <aside aria-label="Cambios en los Términos y la Privacidad" className="bg-blue-50 dark:bg-blue-950/50 border-b border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100">
      <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p>
          El 30 de diciembre de 2026 actualizamos los <Link to="/terminos" className="underline font-semibold">Términos</Link> y
          la <Link to="/privacidad" className="underline font-semibold">Política de Privacidad</Link>: ahora describen el índice
          experimental, detallan qué datos guardamos y cómo borrar la cuenta.
        </p>
        <button onClick={handleClose} className="px-3 py-1.5 rounded-md border border-blue-300 dark:border-blue-700 bg-white dark:bg-gray-800 font-semibold hover:bg-blue-100">
          Entendido
        </button>
      </div>
    </aside>
  );
};

export default TermsNotice;
