import { Link, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/useAuth.js';

function Footer() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="brand">
            <Logo />
            <span>SocietyHub</span>
          </div>
          <p>Discover. Connect. Participate.</p>
        </div>

        <nav aria-label="Explore" className="footer-col">
          <h2>Explore</h2>
          <Link to="/">Home</Link>
          <Link to="/events">Browse Events</Link>
          <Link to="/societies">Societies</Link>
          {user?.role === 'student' && <Link to="/my-tickets">My Tickets</Link>}
          {user?.role === 'organizer' && (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/create-event">Manage Events</Link>
              <Link to="/scan">Scan Tickets</Link>
              <Link to="/my-society">My Society</Link>
            </>
          )}
          {user?.role === 'admin' && <Link to="/admin">Admin Dashboard</Link>}
        </nav>

        <nav aria-label="Account" className="footer-col">
          <h2>Account</h2>
          {!loading && (user ? (
            <>
              <Link to="/profile">My Profile</Link>
              <button type="button" onClick={onLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/signup">Sign Up</Link>
            </>
          ))}
        </nav>
      </div>
      <p className="container footer-copy">© 2026 SocietyHub</p>
    </footer>
  );
}

export default Footer;