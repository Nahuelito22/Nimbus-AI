const API_URL = import.meta.env.VITE_API_URL + '/api';

/** Imagen más reciente; si se pasa una ubicación, el servidor la marca y no la guarda. */
export const getSatelliteImage = async (band, palette, location = null) => {
  const params = new URLSearchParams({ band, palette });
  if (location) {
    params.append('lat', location.lat);
    params.append('lon', location.lon);
  }
  const response = await fetch(`${API_URL}/satellite-image?${params}`).catch((err) => {
    console.error('Error en getSatelliteImage:', err);
    throw new Error('No se pudo conectar con el servidor. Verificá tu conexión.');
  });
  if (!response.ok) throw new Error('No se pudo cargar la imagen satelital. Probá de nuevo en unos minutos.');
  return response.json();
};

export const getSatelliteProduct = async (productId, coords, opts = {}) => {
  try {
    const params = new URLSearchParams();
    params.append('product', productId);

    if (opts.forceRefresh) {
      params.append('refresh', 'true');
    }

    // Añadir coordenadas si están disponibles
    if (coords && typeof coords.lat === 'number' && typeof coords.lon === 'number') {
        params.append('lat', coords.lat);
        params.append('lon', coords.lon);
    }

    const url = `${API_URL}/meteorologist/satellite-product?${params.toString()}`;
    
    // Obtener el token de autenticación (asumiendo que se guarda en localStorage)
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No se encontró el token de autenticación.');
    }

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      let errorData = {};
      try {
        errorData = await response.json();
      } catch {
        // Si la respuesta no es JSON, usa el texto de estado
        errorData.error = response.statusText;
      }
      throw new Error(errorData.error || 'No se pudo cargar el producto satelital.');
    }

    return response.json();

  } catch (err) {
    console.error('Error en getSatelliteProduct:', err);
    throw err;
  }
};