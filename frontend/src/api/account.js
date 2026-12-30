const URL_CUENTA = import.meta.env.VITE_API_URL + '/api/cuenta';

const request = async (token, { method = 'GET', path = '', body } = {}) => {
  let response;
  try {
    response = await fetch(`${URL_CUENTA}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verificá tu conexión.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(response.status === 401
      ? 'Tu sesión venció. Salí y volvé a iniciar sesión.'
      : data.msg || 'No pudimos completar el pedido. Probá de nuevo más tarde.');
  }
  return data;
};

export const getAccount = (token) => request(token);
export const updateName = (token, name) => request(token, { method: 'PUT', body: { name } });
export const changePassword = (token, password, newPassword) =>
  request(token, { method: 'POST', path: '/contrasena', body: { password, new_password: newPassword } });
export const deleteAccount = (token, password) => request(token, { method: 'DELETE', body: { password } });
