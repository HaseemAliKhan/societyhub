import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

function Signup() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', program: '', batch: '', role: 'student',
    societyName: '', societyDescription: '', contactEmail: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  useTitle('Sign Up');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError('Name, email and password are required.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.role === 'organizer' && !form.societyName.trim()) {
      setError('Society name is required for organizers.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      const user = await register(form);
      navigate(user.role === 'organizer' ? '/create-event' : '/my-tickets');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">Join SocietyHub to discover events and get QR tickets.</p>

        {error && <p className="form-error" role="alert">{error}</p>}

        <label htmlFor="name">Full name</label>
        <input id="name" name="name" autoComplete="name" value={form.name} onChange={onChange} required />

        <label htmlFor="email">University email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={onChange} required />

        <label htmlFor="password">Password (min 6 characters)</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          value={form.password} onChange={onChange} required />

        <div className="form-row">
          <div>
            <label htmlFor="program">Program</label>
            <input id="program" name="program" placeholder="e.g. BSCS" value={form.program} onChange={onChange} />
          </div>
          <div>
            <label htmlFor="batch">Batch</label>
            <input id="batch" name="batch" placeholder="e.g. 2023" value={form.batch} onChange={onChange} />
          </div>
        </div>

        <label htmlFor="role">I am a</label>
        <select id="role" name="role" value={form.role} onChange={onChange}>
          <option value="student">Student</option>
          <option value="organizer">Society organizer</option>
        </select>

        {form.role === 'organizer' && (
          <>
            <label htmlFor="societyName">Society name</label>
            <input id="societyName" name="societyName" value={form.societyName} onChange={onChange} required />

            <label htmlFor="societyDescription">What does your society do?</label>
            <textarea id="societyDescription" name="societyDescription" rows="3" maxLength="1000"
              value={form.societyDescription} onChange={onChange} />

            <label htmlFor="contactEmail">Society contact email</label>
            <input id="contactEmail" name="contactEmail" type="email" value={form.contactEmail} onChange={onChange} />

            <p className="small muted">An admin reviews new societies before you can post events.</p>
          </>
        )}

        <button type="submit" className="btn btn-wide" disabled={busy}>
          {busy ? 'Creating account…' : 'Sign Up'}
        </button>

        <p className="small muted center">
          Already have an account? <Link to="/login" className="link-blue">Log in</Link>
        </p>
      </form>
    </div>
  );
}

export default Signup;