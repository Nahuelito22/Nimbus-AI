import React, { useState } from 'react';
import PasswordInput from '../components/PasswordInput';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/auth';

function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    // Campos para Meteorólogo
    licenseNumber: '',
    workplace: '',
    linkedinProfile: ''
  });
  
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      // Preparamos los datos a enviar según el rol
      const dataToSend = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role
      };

      // Agregar campos específicos según el rol
      if (formData.role === 'meteorologo') {
        dataToSend.licenseNumber = formData.licenseNumber;
        dataToSend.workplace = formData.workplace;
        dataToSend.linkedinProfile = formData.linkedinProfile;
      }

      const data = await registerUser(dataToSend);

      // La cuenta ya existe aunque el correo falle: la página de verificación permite pedir otro código
      if (data.correo_enviado === false) {
        navigate('/verify-email', { state: { email: formData.email, emailFailed: true } });
        return;
      }

      setSuccess('Registro exitoso. Revisá tu correo para verificar tu cuenta.');
      
      setTimeout(() => {
        navigate('/verify-email', { state: { email: formData.email } });
      }, 2000);

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="flex justify-center items-center pt-10">
      <section className="max-w-md w-full bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 p-8 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Crear Cuenta</h2>
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-100 dark:bg-red-950 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded relative mb-4">
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="bg-green-100 dark:bg-green-950 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-300 px-4 py-3 rounded relative mb-4">
              <span>{success}</span>
            </div>
          )}

          <div className="mb-4">
            <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="name">Nombre Completo</label>
            <input
              type="text"
              id="name"
              name="name"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
              value={formData.name}
              onChange={handleChange}
              required
              disabled={success}
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={success}
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="password">Contraseña</label>
            <PasswordInput
              autoComplete="new-password"
              minLength={8}
              placeholder="Al menos 8 caracteres"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={success}
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="role">Tipo de cuenta</label>
            <select
              id="role"
              name="role"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
              value={formData.role}
              onChange={handleChange}
              disabled={success}
            >
              <option value="user">Usuario</option>
              <option value="meteorologo">Meteorólogo</option>
            </select>
            {formData.role !== 'user' && (
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                Este perfil necesita aprobación. Mientras se revisa, tu cuenta funciona como la de un usuario.
              </p>
            )}
          </div>

          {/* Campos adicionales según el rol */}
          {formData.role === 'meteorologo' && (
            <>
              <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="licenseNumber">Matrícula Profesional</label>
                <input
                  type="text"
                  id="licenseNumber"
                  name="licenseNumber"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  disabled={success}
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="workplace">Institución/Empresa</label>
                <input
                  type="text"
                  id="workplace"
                  name="workplace"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
                  value={formData.workplace}
                  onChange={handleChange}
                  disabled={success}
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="linkedinProfile">Perfil de LinkedIn (opcional)</label>
                <input
                  type="text"
                  id="linkedinProfile"
                  name="linkedinProfile"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600"
                  value={formData.linkedinProfile}
                  onChange={handleChange}
                  disabled={success}
                />
              </div>
            </>
          )}

          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md transition" disabled={success}>
            Crear Cuenta
          </button>
        </form>
        <div className="mt-4 text-center">
          <p>¿Ya tenés cuenta? <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline">Iniciá sesión</Link></p>
        </div>
      </section>
    </div>
  );
}

export default RegisterPage;