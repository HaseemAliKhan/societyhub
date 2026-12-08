import { useState } from 'react';
import { Link } from 'react-router-dom';

function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    // Connected to the login API in commit #20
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

        <button type="submit" className="btn btn-wide">Log In</button>
        <p className="small muted center">
          New here? <Link to="/signup" className="link-blue">Create an account</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;