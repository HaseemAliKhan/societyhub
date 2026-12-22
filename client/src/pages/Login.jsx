import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  useTitle('Log In');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'organizer' ? '/create-event' : user.role === 'admin' ? '/admin' : '/my-tickets');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Welcome back</h1>
        <p className="muted">Log in to view your tickets and register for events.</p>

        {error && <p className="form-error" role="alert">{error}</p>}

        <label htmlFor="email">University email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={onChange} required />

        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password"
          value={form.password} onChange={onChange} required />

        <p className="small"><Link to="/forgot-password" className="link-blue">Forgot password?</Link></p>

        <button type="submit" className="btn btn-wide" disabled={busy}>
          {busy ? 'Logging in…' : 'Log In'}
        </button>
        <p className="small muted center">
          New here? <Link to="/signup" className="link-blue">Create an account</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;