import React, { useState, useEffect } from 'react';
import { getKeepAliveStatus, toggleKeepAlive } from '../../api/admin';

function KeepAliveManager() {
    const [isEnabled, setIsEnabled] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const data = await getKeepAliveStatus();
                setIsEnabled(data.is_enabled);
            } catch (err) {
                setError('No se pudo obtener el estado del servicio. Asegurate de tener permisos de Superadmin.');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchStatus();
    }, []);

    const handleToggle = async () => {
        try {
            const data = await toggleKeepAlive();
            setIsEnabled(data.is_enabled);
        } catch (err) {
            setError('Error al cambiar el estado del servicio.');
            console.error(err);
        }
    };

    if (isLoading) {
        return <div>Cargando…</div>;
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-2">Mantener activo el modelo anterior (V3.1)</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
                Consulta al modelo cada 45 horas para que Hugging Face no lo suspenda. El índice de riesgo no lo usa: si se desactiva, solo deja de estar siempre disponible ese modelo.
            </p>
            {error && <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>}
            <div className="flex items-center justify-between">
                <div>
                    <span>Estado actual: </span>
                    <span className={`font-bold ${isEnabled ? 'text-green-700 dark:text-green-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        {isEnabled ? 'Activado' : 'Desactivado'}
                    </span>
                </div>
                <button 
                    onClick={handleToggle}
                    className={`px-4 py-2 rounded font-semibold text-white transition-colors ${'bg-blue-600 hover:bg-blue-700'}`}>
                    {isEnabled ? 'Desactivar' : 'Activar'}
                </button>
            </div>
        </div>
    );
}

export default KeepAliveManager;
