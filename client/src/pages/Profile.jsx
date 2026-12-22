import { useState } from 'react';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/useAuth.js';
import { useTitle } from '../utils/useTitle.js';

function Msg({ m }) {
  return m.text
    ? <p className={m.type === 'ok' ? 'notice-success' : 'form-error'} role={m.type === 'ok' ? 'status' : 'alert'}>{m.text}</p>
    : null;
}

function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, program: user.program || '', batch: user.batch || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState('');
  useTitle('My Profile');

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    if (!form.name.trim()) {
      setProfileMsg({ type: 'error', text: 'Name is required.' });
      return;
    }
    setBusy('profile');
    try {
      const res = await api.put('/auth/profile', form);
      updateUser(res.data.user);
      setProfileMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: errorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (pw.newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    setBusy('password');
    try {
      const res = await api.put('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ type: 'ok', text: res.data.message });
    } catch (err) {
      setPwMsg({ type: 'error', text: errorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="container section">
      <h1 className="page-title">My Profile</h1>
      <p className="muted">{user.email} · {user.role}</p>

      <div className="profile-layout">
        <form className="card auth-card" onSubmit={saveProfile} noValidate>
          <h2>Personal details</h2>
          <Msg m={profileMsg} />
          <label htmlFor="name">Full name</label>
          <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <div className="form-row">
            <div>
              <label htmlFor="program">Program</label>
              <input id="program" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })} />
            </div>
            <div>
              <label htmlFor="batch">Batch</label>
              <input id="batch" value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-wide" disabled={busy === 'profile'}>
            {busy === 'profile' ? 'Saving…' : 'Save details'}
          </button>
        </form>

        <form className="card auth-card" onSubmit={savePassword} noValidate>
          <h2>Change password</h2>
          <Msg m={pwMsg} />
          <label htmlFor="currentPassword">Current password</label>
          <input id="currentPassword" type="password" autoComplete="current-password"
            value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
          <label htmlFor="newPassword">New password (min 6 characters)</label>
          <input id="newPassword" type="password" autoComplete="new-password"
            value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
          <button type="submit" className="btn btn-wide" disabled={busy === 'password'}>
            {busy === 'password' ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Profile;