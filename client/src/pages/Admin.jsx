import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { formatShortDate } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

const TABS = ['Overview', 'Societies', 'Users', 'Events'];

function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!stats) return <p className="muted">Loading…</p>;

  const cards = [
    ['Students', stats.students], ['Organizers', stats.organizers],
    ['Approved societies', stats.societies], ['Pending societies', stats.pendingSocieties],
    ['Events', stats.events], ['Upcoming events', stats.upcomingEvents],
    ['Registrations', stats.registrations], ['Attendance rate', `${stats.attendanceRate}%`],
  ];

  return (
    <>
      <div className="stat-row">
        {cards.map(([label, value]) => (
          <div className="stat" key={label}><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>
      <h2 className="manage-heading">Most popular events</h2>
      {stats.popular.length === 0 ? (
        <p className="empty-state">No events yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th scope="col">Event</th><th scope="col">Society</th><th scope="col">Registered</th></tr></thead>
            <tbody>
              {stats.popular.map((e) => (
                <tr key={e._id}><td>{e.title}</td><td>{e.society}</td><td>{e.registeredCount} / {e.capacity}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function AdminSocieties() {
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [rejecting, setRejecting] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    let ignore = false;
    api.get('/societies/admin/all', { params: { status: status === 'all' ? undefined : status } })
      .then((r) => { if (!ignore) setList(r.data); })
      .catch((e) => { if (!ignore) { setError(errorMessage(e)); setList([]); } });
    return () => { ignore = true; };
  }, [status, reloadKey]);

  const review = async (s, decision) => {
    setError('');
    try {
      await api.patch(`/societies/${s._id}/review`, {
        decision, reason: decision === 'rejected' ? reason : undefined,
      });
      setRejecting('');
      setReason('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <div className="chips" role="group" aria-label="Filter societies by status">
        {['pending', 'approved', 'rejected', 'all'].map((f) => (
          <button key={f} type="button" className={`chip${status === f ? ' chip-active' : ''}`}
            aria-pressed={status === f} onClick={() => { setList(null); setStatus(f); }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {list === null ? <p className="muted">Loading…</p> : list.length === 0 ? (
        <p className="empty-state">No {status === 'all' ? '' : status} societies.</p>
      ) : (
        <ul className="manage-list">
          {list.map((s) => (
            <li key={s._id} className="manage-item admin-item">
              <div className="admin-item-main">
                <strong>{s.name}</strong>{' '}
                <span className={`status status-${s.status === 'approved' ? 'attended' : s.status === 'rejected' ? 'cancelled' : 'confirmed'}`}>{s.status}</span>
                <p className="muted">{s.description || 'No description.'}</p>
                <p className="small muted">
                  Applied by {s.owner?.name} ({s.owner?.email}) on {formatShortDate(s.createdAt)}
                  {s.status === 'rejected' && s.rejectionReason ? ` · Reason: ${s.rejectionReason}` : ''}
                </p>
                {rejecting === s._id && (
                  <div className="reject-box">
                    <label htmlFor={`reason-${s._id}`} className="small">Reason for rejecting</label>
                    <input id={`reason-${s._id}`} value={reason} maxLength="200" onChange={(e) => setReason(e.target.value)} />
                    <div className="manage-actions">
                      <button type="button" className="btn" onClick={() => review(s, 'rejected')}>Confirm reject</button>
                      <button type="button" className="btn btn-outline" onClick={() => { setRejecting(''); setReason(''); }}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="manage-actions">
                {s.status !== 'approved' && <button type="button" className="btn" onClick={() => review(s, 'approved')}>Approve</button>}
                {s.status !== 'rejected' && <button type="button" className="btn btn-outline" onClick={() => setRejecting(s._id)}>Reject</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function AdminUsers() {
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    api.get('/admin/users', { params: { search: search.trim() || undefined } })
      .then((r) => { if (!ignore) setUsers(r.data); })
      .catch((e) => { if (!ignore) { setError(errorMessage(e)); setUsers([]); } });
    return () => { ignore = true; };
  }, [search]);

  const toggle = async (u) => {
    const next = u.active === false; // inactive -> activate
    setError('');
    try {
      await api.patch(`/admin/users/${u._id}/active`, { active: next });
      setUsers((all) => all.map((x) => (x._id === u._id ? { ...x, active: next } : x)));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <div className="search-form search-form-light" role="search">
        <label htmlFor="user-search" className="sr-only">Search users</label>
        <input id="user-search" type="search" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {users === null ? <p className="muted">Loading…</p> : users.length === 0 ? (
        <p className="empty-state">No users match.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong><div className="small muted">{u.email}</div></td>
                  <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                  <td>{u.active === false
                    ? <span className="status status-cancelled">Deactivated</span>
                    : <span className="status status-attended">Active</span>}</td>
                  <td>{u.role !== 'admin' && (
                    <button type="button" className="btn btn-outline" onClick={() => toggle(u)}>
                      {u.active === false ? 'Activate' : 'Deactivate'}
                    </button>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function AdminEvents() {
  const [search, setSearch] = useState('');
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    api.get('/admin/events', { params: { search: search.trim() || undefined } })
      .then((r) => { if (!ignore) setEvents(r.data); })
      .catch((e) => { if (!ignore) { setError(errorMessage(e)); setEvents([]); } });
    return () => { ignore = true; };
  }, [search]);

  const remove = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"? Registered students will lose their tickets.`)) return;
    setError('');
    try {
      await api.delete(`/events/${ev._id}`);
      setEvents((all) => all.filter((x) => x._id !== ev._id));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <div className="search-form search-form-light" role="search">
        <label htmlFor="ev-search" className="sr-only">Search events</label>
        <input id="ev-search" type="search" placeholder="Search events or societies…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {events === null ? <p className="muted">Loading…</p> : events.length === 0 ? (
        <p className="empty-state">No events found.</p>
      ) : (
        <ul className="manage-list">
          {events.map((ev) => (
            <li key={ev._id} className="manage-item">
              <div>
                <Link to={`/events/${ev._id}`} className="link-blue">{ev.title}</Link>
                <p className="muted">{ev.society} · {formatShortDate(ev.date)} · {ev.registeredCount}/{ev.capacity} seats</p>
              </div>
              <div className="manage-actions">
                <Link to={`/events/${ev._id}/attendees`} className="btn btn-outline">Attendees</Link>
                <button type="button" className="btn btn-outline" onClick={() => remove(ev)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Admin() {
  const [tab, setTab] = useState('Overview');
  useTitle('Admin');

  return (
    <div className="container section">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="muted">Approve societies, manage users and events, and review overall numbers.</p>
      <div className="chips" role="group" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t} type="button" className={`chip${tab === t ? ' chip-active' : ''}`}
            aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab === 'Overview' && <Overview />}
      {tab === 'Societies' && <AdminSocieties />}
      {tab === 'Users' && <AdminUsers />}
      {tab === 'Events' && <AdminEvents />}
    </div>
  );
}

export default Admin;