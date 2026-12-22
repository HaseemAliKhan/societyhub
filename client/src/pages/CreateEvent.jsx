import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { CATEGORIES } from '../utils/constants.js';
import { formatEventDate } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

const EMPTY = {
  title: '', description: '', category: 'Tech', date: '',
  venue: '', capacity: '', registrationDeadline: '',
};

// ISO string from the server -> value for <input type="datetime-local">
const toInputValue = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function CreateEvent() {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState('');
  const [events, setEvents] = useState(null); // null = loading
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [society, setSociety] = useState(null);
  const [poster, setPoster] = useState(null);
  const [posterKey, setPosterKey] = useState(0); // remounts the file input to clear it
  useTitle('Manage Events');

  useEffect(() => {
    let ignore = false;
    api.get('/events/mine')
      .then((res) => { if (!ignore) setEvents(res.data); })
      .catch((err) => { if (!ignore) { setError(errorMessage(err)); setEvents([]); } });
    return () => { ignore = true; };
  }, [reloadKey]);

  // Admins get a 403 here, which the catch ignores.
  useEffect(() => {
    api.get('/societies/mine').then((res) => setSociety(res.data)).catch(() => setSociety(null));
  }, []);
  const blocked = society && society.status !== 'approved';

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => { setForm(EMPTY); setEditingId(''); setPoster(null); setPosterKey((k) => k + 1); };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!form.title.trim() || !form.description.trim() || !form.date || !form.venue.trim() || !form.capacity) {
      setError('Title, description, date, venue and capacity are required.');
      return;
    }
    if (Number(form.capacity) < 1) {
      setError('Capacity must be at least 1.');
      return;
    }
    if (!editingId && new Date(form.date) < new Date()) {
      setError('The event date must be in the future.');
      return;
    }
    if (form.registrationDeadline && new Date(form.registrationDeadline) > new Date(form.date)) {
      setError('The registration deadline must be before the event starts.');
      return;
    }
    if (poster && !['image/jpeg', 'image/png', 'image/webp'].includes(poster.type)) {
      setError('Poster must be a JPEG, PNG or WebP image.');
      return;
    }
    if (poster && poster.size > 2 * 1024 * 1024) {
      setError('Poster must be 2 MB or smaller.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      date: form.date,
      venue: form.venue.trim(),
      capacity: Number(form.capacity),
      ...(form.registrationDeadline ? { registrationDeadline: form.registrationDeadline } : {}),
    };

    setBusy(true);
    try {
      const res = editingId ? await api.put(`/events/${editingId}`, payload) : await api.post('/events', payload);
      if (poster) {
        try {
          const fd = new FormData();
          fd.append('poster', poster);
          await api.post(`/events/${res.data._id}/poster`, fd);
        } catch (err) {
          setError(`Event saved, but the poster could not be uploaded: ${errorMessage(err)}`);
          setReloadKey((k) => k + 1);
          setBusy(false);
          return;
        }
      }
      setNotice(editingId ? 'Event updated.' : 'Event created.');
      reset();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const onEdit = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      date: toInputValue(ev.date),
      venue: ev.venue,
      capacity: String(ev.capacity),
      registrationDeadline: toInputValue(ev.registrationDeadline),
    });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onDelete = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"? Registered students will lose their tickets.`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/events/${ev._id}`);
      if (editingId === ev._id) reset();
      setNotice('Event deleted.');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="container section">
      <h1 className="page-title">Manage Events</h1>
      <p className="muted">Create events and manage the ones your society has posted.</p>
      <p className="small">
  <Link to="/dashboard" className="link-blue">View dashboard</Link> ·{' '}
  <Link to="/scan" className="link-blue">Scan tickets</Link>
</p>

      <div className="manage-layout">
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2>{editingId ? 'Edit event' : 'Create a new event'}</h2>

          {blocked && (
            <p className="form-error" role="alert">
              {society.status === 'pending'
                ? `Your society "${society.name}" is waiting for admin approval. You can post events once it is approved.`
                : `Your society was rejected: ${society.rejectionReason || 'no reason given'}. Contact student affairs.`}
            </p>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="notice-success" role="status">{notice}</p>}

          <label htmlFor="title">Title</label>
          <input id="title" name="title" value={form.title} onChange={onChange} required />

          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="4" value={form.description} onChange={onChange} required />

          <div className="form-row">
            <div>
              <label htmlFor="category">Category</label>
              <select id="category" name="category" value={form.category} onChange={onChange}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="capacity">Capacity (seats)</label>
              <input id="capacity" name="capacity" type="number" min="1" value={form.capacity} onChange={onChange} required />
            </div>
          </div>

          <label htmlFor="date">Date and time</label>
          <input id="date" name="date" type="datetime-local" value={form.date} onChange={onChange} required />

          <label htmlFor="registrationDeadline">Registration deadline (optional)</label>
          <input id="registrationDeadline" name="registrationDeadline" type="datetime-local"
            value={form.registrationDeadline} onChange={onChange} />

          <label htmlFor="venue">Venue</label>
          <input id="venue" name="venue" value={form.venue} onChange={onChange} required />

          <label htmlFor="poster">Poster (optional, JPEG, PNG or WebP, max 2 MB)</label>
          <input id="poster" key={posterKey} type="file" accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPoster(e.target.files[0] || null)} />

          <button type="submit" className="btn btn-wide" disabled={busy || blocked}>
            {busy ? 'Saving…' : editingId ? 'Save Changes' : 'Create Event'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-outline btn-wide" onClick={reset}>Cancel Editing</button>
          )}
        </form>

        <section aria-label="Your events">
          <h2 className="manage-heading">Your events</h2>
          {events === null ? (
            <p className="muted">Loading…</p>
          ) : events.length === 0 ? (
            <p className="empty-state">You have not created any events yet.</p>
          ) : (
            <ul className="manage-list">
              {events.map((ev) => (
                <li key={ev._id} className="manage-item">
                  <div>
                    <Link to={`/events/${ev._id}`} className="link-blue">{ev.title}</Link>
                    <p className="muted">{formatEventDate(ev.date)} · {ev.venue}</p>
                    <p className="small muted">{ev.registeredCount} of {ev.capacity} seats booked</p>
                  </div>
                  <div className="manage-actions">
                    <Link to={`/events/${ev._id}/attendees`} className="btn btn-outline">Attendees</Link>
                    <button type="button" className="btn btn-outline" onClick={() => onEdit(ev)}>Edit</button>
                    <button type="button" className="btn btn-outline" onClick={() => onDelete(ev)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default CreateEvent;