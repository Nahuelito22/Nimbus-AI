import React, { useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

/** Campo de contraseña con botón para mostrarla. Acepta las mismas propiedades que un input. */
const PasswordInput = (props) => {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? FiEyeOff : FiEye;

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="password-input w-full pl-3 pr-12 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-md text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
      >
        <Icon size={20} aria-hidden="true" />
      </button>
    </div>
  );
};

export default PasswordInput;
