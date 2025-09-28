import React, { useContext, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Laptop } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { token, user, logout } = useContext(AuthContext);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const finishActiveTestIfNeeded = useCallback(async () => {
    if (!token || user?.role !== 'student') {
      return true;
    }

    const activeTestId = localStorage.getItem('activeTestId');
    if (!activeTestId) {
      return true;
    }

    const confirmed = window.confirm(
      'Imate aktivan test. Napuštanjem testa on će biti završen i nećete moći da ga nastavite. Da li želite da nastavite?'
    );

    if (!confirmed) {
      return false;
    }

    await new Promise((resolve) => {
      let handled = false;
      const detail = {
        resolve: () => {
          handled = true;
          resolve();
        },
      };
      window.dispatchEvent(new CustomEvent('app:finishTest', { detail }));
      if (!handled) {
        setTimeout(resolve, 0);
      }
    });

    return true;
  }, [token, user?.role]);

  const handleProtectedNavigation = useCallback(async (event, path, closeMenu = false) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || (typeof event.button === 'number' && event.button !== 0)) {
      return;
    }

    event.preventDefault();

    const canProceed = await finishActiveTestIfNeeded();
    if (!canProceed) {
      return;
    }

    if (closeMenu) {
      setIsMenuOpen(false);
    }

    navigate(path);
  }, [finishActiveTestIfNeeded, navigate]);

  const createNavigationHandler = (path, closeMenu = false) => (event) => {
    handleProtectedNavigation(event, path, closeMenu);
  };

  const handleLogout = async () => {
    const canProceed = await finishActiveTestIfNeeded();
    if (!canProceed) {
      return;
    }

    logout();
    localStorage.removeItem('activeTestId');
    navigate('/');
    setIsMenuOpen(false);
  };

  const getRoleDisplayName = (role) => {
    const roleNames = {
      'student': 'Student',
      'teacher': 'Nastavnik',
      'admin': 'Administrator'
    };
    return roleNames[role] || role;
  };

  return (
    <nav className="bg-white shadow-sm border-b border-neutral-200">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-2"
            onClick={createNavigationHandler('/')}
          >
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
              <Laptop className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-primary-950">
              E-Learning Platforma
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {token ? (
              <>
                <Link
                  to="/"
                  className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                  onClick={createNavigationHandler('/')}
                >
                  Početna
                </Link>
                
                {user?.role === 'student' && (
                  <>
                    <Link
                      to="/test/start"
                      className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/test/start')}
                    >
                      Započnite test
                    </Link>
                    <Link
                      to="/statistika"
                      className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/statistika')}
                    >
                      Statistika
                    </Link>
                  </>
                )}
                
                {(user?.role === 'teacher' || user?.role === 'admin') && (
                  <Link
                    to="/nastavnik/pitanja"
                    className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/nastavnik/pitanja')}
                  >
                    Moja pitanja
                  </Link>
                )}
                
                {user?.role === 'admin' && (
                  <>
                    <Link
                      to="/admin/korisnici"
                      className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/admin/korisnici')}
                    >
                      Korisnici
                    </Link>
                    <Link
                      to="/admin/pitanja"
                      className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/admin/pitanja')}
                    >
                      Pitanja
                    </Link>
                  </>
                )}
                
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-neutral-500">
                    {getRoleDisplayName(user?.role)}
                  </span>
                  <Link
                    to="/podesavanja"
                    className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/podesavanja')}
                  >
                    Podešavanja
                  </Link>
                  <Link
                    to="/profil"
                    className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/profil')}
                  >
                    Profil
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="btn-primary"
                  >
                    Odjavite se
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/prijava"
                  className="text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                  onClick={createNavigationHandler('/prijava')}
                >
                  Prijava
                </Link>
                <Link
                  to="/registracija"
                  className="btn-primary"
                  onClick={createNavigationHandler('/registracija')}
                >
                  Registracija
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-neutral-600 hover:text-primary-500 focus:outline-none focus:text-primary-500"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 border-t border-neutral-200">
              {token ? (
                <>
                  <Link
                    to="/"
                    className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/', true)}
                  >
                    Početna
                  </Link>
                  
                  {user?.role === 'student' && (
                    <>
                      <Link
                        to="/test/start"
                        className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                        onClick={createNavigationHandler('/test/start', true)}
                      >
                        Započni Test
                      </Link>
                      <Link
                        to="/statistika"
                        className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                        onClick={createNavigationHandler('/statistika', true)}
                      >
                        Statistika
                      </Link>
                    </>
                  )}
                  
                  {(user?.role === 'teacher' || user?.role === 'admin') && (
                    <Link
                      to="/nastavnik/pitanja"
                      className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/nastavnik/pitanja', true)}
                    >
                      Moja pitanja
                    </Link>
                  )}
                  
                  {user?.role === 'admin' && (
                    <>
                      <Link
                        to="/admin/korisnici"
                        className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                        onClick={createNavigationHandler('/admin/korisnici', true)}
                      >
                        Korisnici
                      </Link>
                      <Link
                        to="/admin/pitanja"
                        className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                        onClick={createNavigationHandler('/admin/pitanja', true)}
                      >
                        Pitanja
                      </Link>
                    </>
                  )}
                  
                  <div className="border-t border-neutral-200 pt-4 mt-4">
                    <span className="block px-3 py-2 text-sm text-neutral-500">
                      {getRoleDisplayName(user?.role)}
                    </span>
                    <Link
                      to="/podesavanja"
                      className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/podesavanja', true)}
                    >
                      Podešavanja
                    </Link>
                    <Link
                      to="/profil"
                      className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                      onClick={createNavigationHandler('/profil', true)}
                    >
                      Profil
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    >
                      Odjavite se
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    to="/prijava"
                    className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/prijava', true)}
                  >
                    Prijava
                  </Link>
                  <Link
                    to="/registracija"
                    className="block px-3 py-2 text-neutral-600 hover:text-primary-500 transition-colors duration-200"
                    onClick={createNavigationHandler('/registracija', true)}
                  >
                    Registracija
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;

