import React, { createContext, useState, useContext } from 'react';
import { loginUser as apiLogin, resendVerificationEmail } from '../api/auth'; // Importar la nueva función
import { jwtDecode } from 'jwt-decode';

// 1. Crear el Contexto
const AuthContext = createContext();

const NO_SESSION = { token: null, user: null };

const userFromToken = (decodedToken) => ({
  id: decodedToken.id,
  name: decodedToken.name,
  email: decodedToken.sub,
  role: decodedToken.role,
  requestedRole: decodedToken.requested_role ?? null
});

// Se lee antes del primer render: si no, al recargar una ruta protegida la app redirige como si no hubiera sesión.
const readStoredSession = () => {
  const storedToken = localStorage.getItem('authToken');
  if (!storedToken) return NO_SESSION;
  try {
    const decodedToken = jwtDecode(storedToken);
    if (decodedToken.exp >= Date.now() / 1000) {
      return { token: storedToken, user: userFromToken(decodedToken) };
    }
  } catch {
    // Token ilegible: se descarta igual que uno vencido.
  }
  localStorage.removeItem('authToken');
  return NO_SESSION;
};

// 2. Crear el Proveedor del Contexto
export const AuthProvider = ({ children }) => {
  const [initialSession] = useState(readStoredSession);
  const [user, setUser] = useState(initialSession.user);
  const [token, setToken] = useState(initialSession.token);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(initialSession.user));

  // Guarda una sesión nueva: al entrar, o cuando cambian el nombre o la contraseña
  const applyToken = (newToken) => {
    localStorage.setItem('authToken', newToken);
    setToken(newToken);
    setUser(userFromToken(jwtDecode(newToken)));
    setIsAuthenticated(true);
  };

  const login = async (credentials) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiLogin(credentials);
      applyToken(data.access_token);
    } catch (err) {
      // Comprobar si el error es por cuenta no verificada
      if (err.response && err.response.error === 'ACCOUNT_NOT_VERIFIED') {
        // Lanzar un error específico para que la UI lo maneje
        const specificError = new Error('Tu cuenta no ha sido verificada.');
        specificError.code = 'ACCOUNT_NOT_VERIFIED';
        setError(specificError.message); // También actualizamos el estado de error
        throw specificError;
      }
      setError(err.message);
      setIsAuthenticated(false);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  };

  // El valor que se comparte a los componentes hijos
  const value = {
    user,
    token,
    isAuthenticated,
    error,
    loading,
    login,
    applyToken,
    logout,
    resendVerificationEmail // Exponer la nueva función
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// 3. Hook personalizado para usar el contexto fácilmente
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};