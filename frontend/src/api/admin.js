const API_URL = import.meta.env.VITE_API_URL + '/api';

const getAuthToken = () => {
    return localStorage.getItem('authToken');
};
const apiRequest = async (url, method = 'GET', body = null) => {
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`
    };

    const config = {
        method,
        headers,
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    const response = await fetch(url, config).catch(() => {
        throw new Error('No se pudo conectar con el servidor. Verificá tu conexión.');
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.msg || errorData.error || errorData.message || 'El servidor no pudo completar el pedido.');
    }

    return response.json();
};

export const getAllUsers = async () => {
    return await apiRequest(`${API_URL}/admin/users`);
};

export const approveUser = async (userId) => {
    return await apiRequest(`${API_URL}/admin/approve/${userId}`, 'POST');
};

export const rejectUser = async (userId) => {
    return await apiRequest(`${API_URL}/admin/reject/${userId}`, 'POST');
};

export const suspendUser = async (userId) => {
    return await apiRequest(`${API_URL}/admin/suspend/${userId}`, 'POST');
};

export const unbanUser = async (userId) => {
    return await apiRequest(`${API_URL}/admin/unban/${userId}`, 'POST');
};

export const changeUserRole = async (userId, newRole) => {
    return await apiRequest(`${API_URL}/admin/role/${userId}`, 'PUT', { role: newRole });
};

export const getLogs = async () => {
    return await apiRequest(`${API_URL}/admin/logs`);
};

export const testOpenMeteo = async () => {
    return await apiRequest(`${API_URL}/admin/test/open-meteo`);
};

export const testGoesSatellite = async () => {
    return await apiRequest(`${API_URL}/admin/test/goes-satellite`);
};

export const testNewsApi = async () => {
    return await apiRequest(`${API_URL}/admin/test/news`);
};

export const testHuggingFace = async () => {
    return await apiRequest(`${API_URL}/admin/test/huggingface`);
};

export const getDiskUsage = async () => {
    return await apiRequest(`${API_URL}/disk-usage`);
};

export const getIndexLog = async () => {
    return await apiRequest(`${API_URL}/admin/registro-indice`);
};

export const getKeepAliveStatus = async () => {
    return await apiRequest(`${API_URL}/admin/keep-alive`);
};

export const toggleKeepAlive = async () => {
    return await apiRequest(`${API_URL}/admin/keep-alive`, 'POST');
};