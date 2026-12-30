const API_URL = import.meta.env.VITE_API_URL + '/api';

export const loginUser = async (credentials) => {
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.msg || "Error al iniciar sesión.");
      error.response = data;
      throw error;
    }

    // 👉 Guarda el token con la misma key que usa el resto del front
    if (data.access_token) {
      localStorage.setItem("authToken", data.access_token);
    }

    return data;
  } catch (error) {
    if (error.message === "Failed to fetch") {
      throw new Error("No se pudo conectar con el servidor. Verificá tu conexión.");
    }
    throw error;
  }
};

export const registerUser = async (userData) => {
  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    const data = await response.json();

    if (!response.ok) {
      // Manejar diferentes tipos de errores
      if (response.status === 400 && data.msg.includes('ya está registrado')) {
        throw new Error('El email ya está registrado. Iniciá sesión o usá otro email.');
      } else if (response.status === 400 && data.msg.includes('requeridos')) {
        throw new Error('Completá todos los campos requeridos.');
      } else {
        throw new Error(data.msg || 'Error al registrar el usuario.');
      }
    }

    return data;
  } catch (error) {
    // Si el error es de red o el servidor no responde
    if (error.message === 'Failed to fetch') {
      throw new Error('No se pudo conectar con el servidor. Verificá tu conexión.');
    }
    // Re-lanzar otros errores
    throw error;
  }
};

export const resendVerificationEmail = async (email) => {
  try {
    const response = await fetch(`${API_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.msg || 'Error al reenviar el correo de verificación.');
    }

    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      throw new Error('No se pudo conectar con el servidor.');
    }
    throw error;
  }
};

const postJson = async (path, body) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verificá tu conexión.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.msg || 'No pudimos completar el pedido. Probá de nuevo más tarde.');
  }
  return data;
};

export const requestPasswordReset = (email) => postJson('/auth/forgot-password', { email });

export const resetPassword = (token, password) => postJson('/auth/reset-password', { token, password });
