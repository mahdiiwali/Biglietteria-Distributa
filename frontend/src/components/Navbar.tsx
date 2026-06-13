// ============================================================
// Navbar Component
// ============================================================
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Ticket, CalendarDays, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar" id="main-navbar">
      <div className="navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="navbar__logo-icon">
            <Ticket size={18} />
          </div>
          <span>Biglietteria</span>
        </Link>

        {/* Desktop Links */}
        <div className="navbar__links">
          <NavLink
            to="/events"
            className={({ isActive }) =>
              `navbar__link ${isActive ? 'navbar__link--active' : ''}`
            }
            id="nav-events"
          >
            <CalendarDays size={16} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Eventi
          </NavLink>

          {isAuthenticated && (
            <NavLink
              to="/tickets"
              className={({ isActive }) =>
                `navbar__link ${isActive ? 'navbar__link--active' : ''}`
              }
              id="nav-tickets"
            >
              <Ticket size={16} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              I miei biglietti
            </NavLink>
          )}
        </div>

        {/* User Area */}
        <div className="navbar__user">
          {isAuthenticated ? (
            <>
              <div className="navbar__avatar" title={user?.full_name}>
                {user?.full_name?.charAt(0).toUpperCase()}
              </div>
              <button className="btn btn--ghost btn--sm" onClick={handleLogout} id="btn-logout">
                <LogOut size={16} />
                <span className="hide-mobile">Esci</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost btn--sm" id="btn-login-nav">
                Accedi
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm" id="btn-register-nav">
                Registrati
              </Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ display: 'none' }}
            id="btn-mobile-menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
