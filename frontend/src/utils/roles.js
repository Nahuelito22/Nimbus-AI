export const ROLE_LABELS = {
  user: 'Usuario',
  defensa_civil: 'Defensa Civil',
  meteorologo: 'Meteorólogo',
  cientifico_datos: 'Científico de Datos',
  admin: 'Administrador',
  superadmin: 'Superadmin',
};

const PROFESSIONAL_ROLES = ['defensa_civil', 'meteorologo', 'cientifico_datos'];

export const isPendingRequest = (user) => PROFESSIONAL_ROLES.includes(user.role) && user.role_status !== 'approved';
