const API_URL = import.meta.env.VITE_API_URL + '/api';

export const getWeatherByCity = async (cityName) => {
    try {
        const url = `${API_URL}/meteo/ciudad/${cityName}`;
        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({})); // Intenta obtener detalles del error
            throw new Error(errorData.error || 'No se pudo obtener el clima de la ciudad.');
        }

        return response.json();
    } catch (err) {
        console.error(`Error in getWeatherByCity for ${cityName}:`, err);
        throw err;
    }
};

export const getStormVariables = async ({ lat, lon }) => {
  const params = new URLSearchParams({ lat, lon });
  let response;
  try {
    response = await fetch(`${API_URL}/meteorologist/storm-variables?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` },
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifica tu conexión.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.msg || 'No se pudo cargar el pronóstico.');
  return data;
};
