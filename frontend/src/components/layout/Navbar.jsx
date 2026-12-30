import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggleButton from './ThemeToggleButton';
import { toolsFor } from '../../utils/roles';


function Navbar() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const renderLinks = (isMobile = false) => {
    const linkClass = isMobile ? 'block px-3 py-2 rounded-md text-base font-medium text-gray-800 dark:text-gray-200' : 'text-white/80 hover:text-white';
    const activeLinkClass = isMobile ? 'bg-gray-200 dark:bg-gray-700' : 'text-white font-semibold';

    return (
      <>
        {user ? (
          <>
            {[{ path: '/dashboard', label: 'Tablero' }, { path: '/datos', label: 'Datos' }, ...toolsFor(user)].map(({ path, label }) => (
              <NavLink key={path} to={path} onClick={isMobile ? closeMobileMenu : undefined} className={({ isActive }) => `${linkClass} ${isActive ? activeLinkClass : ''}`}>
                {label}
              </NavLink>
            ))}

            <NavLink to="/cuenta" onClick={isMobile ? closeMobileMenu : undefined} title="Mi cuenta" className={({ isActive }) => `${linkClass} ${isActive ? activeLinkClass : ''} ${isMobile ? '' : 'max-w-[12rem] truncate'}`}>
              {isMobile ? 'Mi cuenta' : (user.name || 'Mi cuenta')}
            </NavLink>

            <button onClick={() => { logout(); closeMobileMenu(); }} className={`px-3 py-1 rounded ${isMobile ? 'w-full text-left text-white bg-red-500' : 'bg-red-600 hover:bg-red-700'}`}>Salir</button>
          </>
        ) : (
          <>
            <NavLink to="/" onClick={isMobile ? closeMobileMenu : undefined} className={({ isActive }) => `${linkClass} ${isActive ? activeLinkClass : ''}`}>Inicio</NavLink>
            <NavLink to="/datos" onClick={isMobile ? closeMobileMenu : undefined} className={({ isActive }) => `${linkClass} ${isActive ? activeLinkClass : ''}`}>Datos</NavLink>
            <NavLink to="/login" onClick={isMobile ? closeMobileMenu : undefined} className={({ isActive }) => `${linkClass} ${isActive ? activeLinkClass : ''}`}>Iniciar Sesión</NavLink>
            <NavLink to="/register" onClick={isMobile ? closeMobileMenu : undefined} className={`px-3 py-1 rounded ${isMobile ? 'block text-white bg-[#00809a]' : 'bg-white text-[#10171a] hover:bg-white/90'}`}>Registrate</NavLink>
          </>
        )}
      </>
    );
  };

  return (
    <header className="bg-[#10171a] text-white border-b border-white/10 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" onClick={closeMobileMenu} className="flex items-center space-x-2">
          <img src="/logo-nav.webp" alt="Logo" className="h-10 w-auto" />
          <span className="text-lg font-semibold tracking-tight">Nimbus</span>
        </Link>
        <div className="flex items-center">
            <nav className="hidden lg:flex items-center space-x-4">
              {renderLinks()}
            </nav>
            <div className="ml-4">
                <ThemeToggleButton />
            </div>
            <div className="lg:hidden ml-2">
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={mobileMenuOpen} className="p-2 -mr-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}></path>
                </svg>
              </button>
            </div>
        </div>
      </div>
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {renderLinks(true)}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
