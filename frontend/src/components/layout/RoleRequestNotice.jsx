import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/roles';

const RoleRequestNotice = () => {
  const { user } = useAuth();
  if (!user?.requestedRole) return null;

  return (
    <aside aria-label="Solicitud de perfil" className="bg-amber-50 border-b border-amber-300 text-amber-950 px-4 sm:px-6 py-3 text-sm">
      <strong>Tu solicitud de perfil {ROLE_LABELS[user.requestedRole] ?? user.requestedRole} está en revisión.</strong>{' '}
      Mientras tanto puedes usar Nimbus como usuario. Para ver si ya se aprobó, cierra la sesión y vuelve a entrar.
    </aside>
  );
};

export default RoleRequestNotice;
