export const ROLE_LABELS = {
  user: 'Usuario',
  defensa_civil: 'Defensa Civil',
  meteorologo: 'Meteorólogo',
  cientifico_datos: 'Científico de Datos',
  admin: 'Administrador',
  superadmin: 'Superadmin',
};

// Herramientas que se suman al tablero según el rol. El menú y las rutas salen de esta lista.
export const TOOLS = [
  { path: '/meteorologist-dashboard', label: 'Meteorología', roles: ['meteorologo', 'admin', 'superadmin'] },
  { path: '/civil-defense-dashboard', label: 'Defensa Civil', roles: ['defensa_civil', 'admin', 'superadmin'] },
  { path: '/data-scientist-dashboard', label: 'Datos', roles: ['cientifico_datos', 'admin', 'superadmin'] },
  { path: '/admin', label: 'Administración', roles: ['admin', 'superadmin'] },
];

export const toolsFor = (user) => (user ? TOOLS.filter((tool) => tool.roles.includes(user.role)) : []);

const PROFESSIONAL_ROLES = ['defensa_civil', 'meteorologo', 'cientifico_datos'];

export const isPendingRequest = (user) => PROFESSIONAL_ROLES.includes(user.role) && user.role_status !== 'approved';
