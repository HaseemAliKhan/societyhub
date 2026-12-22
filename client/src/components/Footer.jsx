import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

function Footer() {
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
          <Link to="/my-tickets">My Tickets</Link>
          <Link to="/societies">Societies</Link>
        </nav>
        <nav aria-label="Account" className="footer-col">
          <h2>Account</h2>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign Up</Link>
        </nav>
      </div>
      <p className="container footer-copy">© 2026 SocietyHub</p>
    </footer>
  );
}

export default Footer;