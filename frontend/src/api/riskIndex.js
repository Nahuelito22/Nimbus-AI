const API_URL = import.meta.env.VITE_API_URL + '/api';

// Índice de riesgo para mañana, por zona. Ver docs/diseno/indice-riesgo-manana.md
export const getRiskIndex = async () => {
  const response = await fetch(`${API_URL}/indice-riesgo`);
  if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
  return response.json();
};
