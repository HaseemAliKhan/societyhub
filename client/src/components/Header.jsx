import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/useAuth.js';

function Header() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/events', label: 'Events' },
    { to: '/societies', label: 'Societies' },
    ...(user?.role === 'student' ? [{ to: '/my-tickets', label: 'My Tickets' }] : []),
  ...(user?.role === 'organizer' ? [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/create-event', label: 'Events' },
  { to: '/scan', label: 'Scan' },
  { to: '/my-society', label: 'My Society' },
] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  const onLogout = () => {
    logout();
    close();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" onClick={close} aria-label="SocietyHub home">
          <Logo />
          <span>SocietyHub</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div id="main-nav" className={`nav-wrap${open ? ' open' : ''}`}>
          <nav aria-label="Main navigation">
            <ul className="nav-list">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className="nav-link" onClick={close}>
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="auth-links">
            {user ? (
              <>
                <Link to="/profile" className="user-name" onClick={close}>{user.name}</Link>
                <button type="button" className="btn btn-outline" onClick={onLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline" onClick={close}>Login</Link>
                <Link to="/signup" className="btn" onClick={close}>Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;