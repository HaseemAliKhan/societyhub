import { Link } from 'react-router-dom';
import { useTitle } from '../utils/useTitle.js';

function NotFound() {

useTitle('Page Not Found');

  return (
    <div className="container section">
      <p className="empty-state">Page not found.</p>
      <Link to="/" className="btn btn-block">Back to home</Link>
    </div>
  );
}

export default NotFound;