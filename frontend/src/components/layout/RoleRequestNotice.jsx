import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/roles';

const RoleRequestNotice = () => {
  const { user } = useAuth();
  if (!user?.requestedRole) return null;

  return (
    <aside aria-label="Solicitud de perfil" className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 px-4 sm:px-6 py-3 text-sm">
      <strong>Tu solicitud de perfil {ROLE_LABELS[user.requestedRole] ?? user.requestedRole} está en revisión.</strong>{' '}
      Mientras tanto podés usar Nimbus como usuario. Para ver si ya se aprobó, cerrá la sesión y volvé a entrar.
    </aside>
  );
};

export default RoleRequestNotice;
