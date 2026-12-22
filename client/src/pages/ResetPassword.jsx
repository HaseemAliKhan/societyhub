import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

function ResetPassword() {
  const { token } = useParams();
  const [link, setLink] = useState('checking'); // checking | valid | invalid
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useTitle('Reset Password');

  // Check the link as soon as the page opens
  useEffect(() => {
    let ignore = false;
    api.get(`/auth/reset/${token}`)
      .then(() => { if (!ignore) setLink('valid'); })
      .catch(() => { if (!ignore) setLink('invalid'); });
    return () => { ignore = true; };
  }, [token]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/auth/reset/${token}`, { password: form.password });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (link === 'checking') return <p className="container section muted">Checking your link…</p>;

  if (link === 'invalid') {
    return (
      <div className="container auth-wrap">
        <div className="card auth-card">
          <h1>Link not valid</h1>
          <p className="form-error" role="alert">This reset link is invalid or has expired.</p>
          <Link to="/forgot-password" className="btn btn-wide">Request a new link</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Choose a new password</h1>
        {done ? (
          <>
            <p className="notice-success" role="status">Password updated.</p>
            <Link to="/login" className="btn btn-wide">Go to login</Link>
          </>
        ) : (
          <>
            {error && <p className="form-error" role="alert">{error}</p>}
            <label htmlFor="password">New password (min 6 characters)</label>
            <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} required />
            <label htmlFor="confirm">Confirm new password</label>
            <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} required />
            <button type="submit" className="btn btn-wide" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
          </>
        )}
      </form>
    </div>
  );
}

export default ResetPassword;