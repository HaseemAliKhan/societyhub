import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

const STATUS_TEXT = {
  pending: 'Waiting for admin approval. You can post events once approved.',
  approved: 'Approved. Your society page is public.',
  rejected: 'Rejected. Update your details and save to apply again.',
};

function MySociety() {
  const [society, setSociety] = useState(null); // null = loading
  const [form, setForm] = useState({ description: '', contactEmail: '', logoUrl: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useTitle('My Society');

  useEffect(() => {
    api.get('/societies/mine')
      .then((res) => {
        setSociety(res.data || false);
        if (res.data) {
          setForm({
            description: res.data.description || '',
            contactEmail: res.data.contactEmail || '',
            logoUrl: res.data.logoUrl || '',
          });
        }
      })
      .catch((err) => { setError(errorMessage(err)); setSociety(false); });
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (form.logoUrl && !/^https?:\/\/\S+$/i.test(form.logoUrl.trim())) {
      setError('Logo must be a link starting with http:// or https://.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.put('/societies/mine', form);
      setSociety(res.data);
      setNotice(res.data.status === 'pending' ? 'Saved. Your society is waiting for approval.' : 'Saved.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (society === null) return <p className="container section muted">Loading…</p>;

  return (
    <div className="container section">
      <h1 className="page-title">My Society</h1>
      {society ? (
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2>{society.name}</h2>
          <p>
            <span className={`status status-${society.status === 'approved' ? 'attended' : society.status === 'rejected' ? 'cancelled' : 'confirmed'}`}>{society.status}</span>
          </p>
          <p className="muted">{STATUS_TEXT[society.status]}</p>
          {society.status === 'rejected' && society.rejectionReason && (
            <p className="form-error" role="alert">Reason: {society.rejectionReason}</p>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="notice-success" role="status">{notice}</p>}

          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="4" maxLength="1000" value={form.description} onChange={onChange} />

          <label htmlFor="contactEmail">Contact email</label>
          <input id="contactEmail" name="contactEmail" type="email" value={form.contactEmail} onChange={onChange} />

          <label htmlFor="logoUrl">Logo link (optional)</label>
          <input id="logoUrl" name="logoUrl" placeholder="https://…" value={form.logoUrl} onChange={onChange} />

          <button type="submit" className="btn btn-wide" disabled={busy}>
            {busy ? 'Saving…' : society.status === 'rejected' ? 'Save and Apply Again' : 'Save Changes'}
          </button>
        </form>
      ) : (
        <p className="empty-state">{error || 'No society is linked to this account.'}</p>
      )}
    </div>
  );
}

export default MySociety;