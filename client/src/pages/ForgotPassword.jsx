import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useTitle('Forgot Password');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/auth/forgot', { email });
      setNotice(res.data.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Forgot password</h1>
        <p className="muted">Enter your university email and we will send you a reset link.</p>

        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="notice-success" role="status">{notice}</p>}

        <label htmlFor="email">University email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <button type="submit" className="btn btn-wide" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <p className="small muted center"><Link to="/login" className="link-blue">Back to login</Link></p>
      </form>
    </div>
  );
}

export default ForgotPassword;