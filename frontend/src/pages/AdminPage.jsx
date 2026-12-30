import React, { useState, useEffect } from 'react';
import {
    getAllUsers,
    approveUser,
    rejectUser,
    changeUserRole,
    suspendUser,
    unbanUser
} from '../api/admin';
import { useAuth } from '../context/AuthContext';
import ServiceStatusDashboard from '../components/ServiceStatusDashboard';
import DiskUsageMonitor from '../components/DiskUsageMonitor';
import SiteStats from '../components/SiteStats'; // 1. Importar SiteStats
import KeepAliveManager from '../components/admin/KeepAliveManager';
import { ROLE_LABELS, isPendingRequest } from '../utils/roles';

// El enlace lo escribe quien se registra: solo se vuelve clicable si es una dirección web.
const ProfileLink = ({ url }) => {
    if (!url) return 'No especificado';
    if (!/^https?:\/\//i.test(url)) return url;
    return <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{url}</a>;
};

function AdminPage() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // State for role change modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedRole, setSelectedRole] = useState('');
    
    // State for details modal
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedUserForDetails, setSelectedUserForDetails] = useState(null);

    const [roleFilter, setRoleFilter] = useState('all');

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const usersData = await getAllUsers();
            setUsers(usersData);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleApprove = async (userId) => {
        try {
            await approveUser(userId);
            fetchUsers(); // Refresh users after action
        } catch (err) {
            setError(err.message);
        }
    };

    const handleReject = async (userId) => {
        if (window.confirm('¿Seguro que querés rechazar esta solicitud y degradar al usuario a rol normal?')) {
            try {
                await rejectUser(userId);
                fetchUsers(); // Refresh users after action
            } catch (err) {
                setError(err.message);
            }
        }
    };

    const handleSuspend = async (userId) => {
        if (window.confirm('¿Seguro que querés suspender a este usuario? No podrá iniciar sesión.')) {
            try {
                await suspendUser(userId);
                fetchUsers();
            } catch (err) {
                setError(err.message);
            }
        }
    };

    const handleUnban = async (userId) => {
        try {
            await unbanUser(userId);
            fetchUsers();
        } catch (err) {
            setError(err.message);
        }
    };

    const openChangeRoleModal = (user) => {
        setSelectedUser(user);
        setSelectedRole(user.role);
        setIsModalOpen(true);
    };

    const handleRoleChange = async () => {
        if (!selectedUser || !selectedRole) return;
        try {
            await changeUserRole(selectedUser.id, selectedRole);
            fetchUsers(); // Refresh users after action
            setIsModalOpen(false);
            setSelectedUser(null);
        } catch (err) {
            setError(err.message);
        }
    };

    const openDetailsModal = (user) => {
        setSelectedUserForDetails(user);
        setIsDetailsModalOpen(true);
    };

    const closeDetailsModal = () => {
        setIsDetailsModalOpen(false);
        setSelectedUserForDetails(null);
    };

    const renderUserStatus = (user) => {
        if (user.is_suspended) {
            return <span className="bg-red-200 text-red-800 dark:text-red-200 text-xs font-medium me-2 px-2.5 py-0.5 rounded">Suspendido</span>;
        }
        if (!user.is_verified) {
            return <span className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 text-xs font-medium me-2 px-2.5 py-0.5 rounded">Correo sin verificar</span>;
        }
        if (isPendingRequest(user)) {
            return <span className="bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200 text-xs font-medium me-2 px-2.5 py-0.5 rounded">Espera aprobación</span>;
        }
        return <span className="bg-green-100 dark:bg-green-950 text-green-800 dark:text-green-200 text-xs font-medium me-2 px-2.5 py-0.5 rounded">Activo</span>;
    };

    const renderUserActions = (user) => {
        if (currentUser && currentUser.id === user.id) {
            return <span className="text-xs text-gray-500 dark:text-gray-400">No se puede modificar a sí mismo</span>;
        }

        if (['admin', 'superadmin'].includes(user.role) && currentUser.role !== 'superadmin') {
            return <span className="text-xs text-gray-500 dark:text-gray-400">Solo un Superadmin puede modificar a un Admin</span>;
        }

        return (
            <div className="flex items-center">
                <button onClick={() => openDetailsModal(user)} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 mr-3 text-sm font-semibold">Ver Detalles</button>
                
                {isPendingRequest(user) && (
                    <button onClick={() => handleApprove(user.id)} className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 mr-3 text-sm font-semibold">Aprobar</button>
                )}

                {![ 'user', 'admin', 'superadmin' ].includes(user.role) && (
                    <button onClick={() => handleReject(user.id)} className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 mr-3 text-sm">Rechazar</button>
                )}

                {user.is_suspended ? (
                    <button onClick={() => handleUnban(user.id)} className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 mr-3 text-sm font-semibold">Quitar Suspensión</button>
                ) : (
                    <button onClick={() => handleSuspend(user.id)} className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 mr-3 text-sm">Suspender</button>
                )}
                
                <button onClick={() => openChangeRoleModal(user)} className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 text-sm">Editar Rol</button>
            </div>
        );
    };

    const filteredUsers = users.filter(user => {
        if (roleFilter === 'all') {
            return true;
        }
        if (roleFilter === 'pending') {
            return isPendingRequest(user);
        }
        return user.role === roleFilter;
    });
    const pendingCount = users.filter(isPendingRequest).length;

    return (
        <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
            <h1 className="text-3xl font-bold mb-8 text-gray-800 dark:text-gray-100">Panel de Administración</h1>

            {/* 2. Renderizar SiteStats y pasarle los usuarios */}
            <SiteStats users={users} />

            {/* User Management Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-8">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Gestión de Usuarios</h2>
                    <div>
                        <label htmlFor="role-filter" className="mr-2 font-medium text-sm">Mostrar:</label>
                        <select
                            id="role-filter"
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            className="px-3 py-1 border rounded-md text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 dark:border-gray-600"
                        >
                            <option value="all">Todos</option>
                            <option value="pending">Esperan aprobación ({pendingCount})</option>
                            <option value="user">Usuario</option>
                            <option value="admin">Administrador</option>
                            <option value="superadmin">Superadmin</option>
                            <option value="defensa_civil">Defensa Civil</option>
                            <option value="meteorologo">Meteorólogo</option>
                            <option value="cientifico_datos">Científico de Datos</option>
                        </select>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <thead>
                            <tr className="w-full bg-gray-100 dark:bg-gray-700 text-left text-sm font-semibold text-gray-600 dark:text-gray-300">
                                <th className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">Nombre</th>
                                <th className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">Email</th>
                                <th className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">Rol</th>
                                <th className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">Estado</th>
                                <th className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-4">Cargando usuarios...</td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-4 text-red-600 dark:text-red-400">Error: {error}</td>
                                </tr>
                            ) : filteredUsers.map(user => (
                                <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <td className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">{user.name}</td>
                                    <td className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">{user.email}</td>
                                    <td className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">{ROLE_LABELS[user.role] ?? user.role}</td>
                                    <td className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">{renderUserStatus(user)}</td>
                                    <td className="py-2 px-4 border-b border-gray-200 dark:border-gray-700">{renderUserActions(user)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <DiskUsageMonitor />
            <ServiceStatusDashboard />

            {currentUser && currentUser.role === 'superadmin' && (
                <KeepAliveManager />
            )}

            {/* Modales (sin cambios) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center">
                    <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-md">
                        <h3 className="text-lg font-bold mb-4">Cambiar Rol de {selectedUser?.name}</h3>
                        <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="w-full px-3 py-2 border rounded-md mb-4 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 dark:border-gray-600">
                            <option value="user">Usuario</option>
                            <option value="admin">Administrador</option>
                            <option value="superadmin">Superadmin</option>
                            <option value="defensa_civil">Defensa Civil</option>
                            <option value="meteorologo">Meteorólogo</option>
                            <option value="cientifico_datos">Científico de Datos</option>
                        </select>
                        <div className="flex justify-end">
                            <button onClick={() => setIsModalOpen(false)} className="bg-gray-300 hover:bg-gray-400 text-black dark:text-gray-100 px-4 py-2 rounded-md mr-2">Cancelar</button>
                            <button onClick={handleRoleChange} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md">Guardar Cambios</button>
                        </div>
                    </div>
                </div>
            )}

            {isDetailsModalOpen && selectedUserForDetails && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center">
                    <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-lg">
                        <h3 className="text-xl font-bold mb-4">Detalles de {selectedUserForDetails.name}</h3>
                        <div className="space-y-2 text-sm">
                            <p><strong>Email:</strong> {selectedUserForDetails.email}</p>
                            <p><strong>Rol:</strong> {ROLE_LABELS[selectedUserForDetails.role] ?? selectedUserForDetails.role}</p>
                            <hr className="my-3"/>
                            
                            {selectedUserForDetails.role === 'defensa_civil' && (
                                <>
                                    <h4 className="text-md font-semibold mt-2">Información de Defensa Civil</h4>
                                    <p><strong>Institución:</strong> {selectedUserForDetails.institution || 'No especificado'}</p>
                                    <p><strong>Legajo:</strong> {selectedUserForDetails.employee_id || 'No especificado'}</p>
                                    <p><strong>Correo institucional:</strong> {selectedUserForDetails.institutional_email || 'No especificado'}</p>
                                </>
                            )}

                            {selectedUserForDetails.role === 'meteorologo' && (
                                <>
                                    <h4 className="text-md font-semibold mt-2">Información de Meteorólogo</h4>
                                    <p><strong>Matrícula Profesional:</strong> {selectedUserForDetails.license_number || 'No especificado'}</p>
                                    <p><strong>Lugar de Trabajo:</strong> {selectedUserForDetails.workplace || 'No especificado'}</p>
                                    <p><strong>Perfil de LinkedIn:</strong> <ProfileLink url={selectedUserForDetails.linkedin_profile} /></p>
                                </>
                            )}

                            {selectedUserForDetails.role === 'cientifico_datos' && (
                                <>
                                    <h4 className="text-md font-semibold mt-2">Información de Científico de Datos</h4>
                                    <p><strong>Organización:</strong> {selectedUserForDetails.organization || 'No especificado'}</p>
                                    <p><strong>Perfil de GitHub:</strong> <ProfileLink url={selectedUserForDetails.github_profile} /></p>
                                    <p><strong>Motivo:</strong> {selectedUserForDetails.interest_description || 'No especificado'}</p>
                                </>
                            )}
                        </div>
                        <div className="flex justify-end mt-6">
                            <button onClick={closeDetailsModal} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md">Cerrar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminPage;