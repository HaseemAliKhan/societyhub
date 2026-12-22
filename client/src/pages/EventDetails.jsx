import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/useAuth.js';
import { formatLongDate, formatTime, formatShortDate } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState({ id: '', event: null });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }
  useTitle(state.event?.title);

  useEffect(() => {
    let ignore = false;
    api.get(`/events/${id}`)
      .then((res) => { if (!ignore) setState({ id, event: res.data }); })
      .catch(() => { if (!ignore) setState({ id, event: null }); });
    return () => { ignore = true; };
  }, [id]);

  if (state.id !== id) {
    return <p className="container section muted">Loading…</p>;
  }

  const { event } = state;
  if (!event) {
    return (
      <div className="container section">
        <p className="empty-state">Event not found.</p>
        <Link to="/events" className="btn btn-outline btn-block">Back to events</Link>
      </div>
    );
  }

  const seatsLeft = event.capacity - event.registeredCount;
  const percent = Math.round((event.registeredCount / event.capacity) * 100);
  const soldOut = seatsLeft <= 0;
  const fillingFast = !soldOut && percent >= 70;
  const notStudent = user && user.role !== 'student';

  const handleRegister = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await api.post(`/registrations/${event._id}`);
      // Update the seat bar without another request
      setState((s) => ({ ...s, event: { ...s.event, registeredCount: s.event.registeredCount + 1 } }));
      setNotice({ type: 'success', text: 'Registration successful! Your QR ticket is now in My Tickets.' });
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container section">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/events">Events</Link> /{' '}
        <span aria-current="page">{event.title}</span>
      </nav>

      <div className="details-layout">
        <div>
          <div
            className={`details-banner banner-${event.category.toLowerCase()}${event.posterUrl ? ' has-poster' : ''}`}
            style={event.posterUrl ? { backgroundImage: `url(${event.posterUrl})` } : undefined}
            role="img"
            aria-label={`${event.title} event poster`}
          />
          <span className="badge badge-blue">{event.category}</span>
          <h1 className="details-title">{event.title}</h1>

          <section className="card">
            <h2>About this event</h2>
            <p>{event.description}</p>
          </section>
        </div>

        <aside className="card details-card" aria-label="Event details">
          <h2>Event Details</h2>
          <dl className="detail-list">
            <div><dt>Date</dt><dd>{formatLongDate(event.date)}</dd></div>
            <div><dt>Time</dt><dd>{formatTime(event.date)}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue}</dd></div>
            <div><dt>Organizing Society</dt><dd>{event.society}</dd></div>
          </dl>

          <div className="seats">
            <div className="seats-row">
              <span>Seats available</span>
              <strong>{seatsLeft} of {event.capacity} left</strong>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-label="Seats booked"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div className="bar-fill" style={{ width: `${percent}%` }} />
            </div>
            <div className="seats-row small muted">
              <span>{event.registeredCount} registered · {percent}% booked</span>
              {fillingFast && <span className="tag tag-amber">Filling fast</span>}
              {soldOut && <span className="tag tag-red">Sold out</span>}
            </div>
          </div>

          {notice && (
            <p
              className={notice.type === 'success' ? 'notice-success' : 'form-error'}
              role={notice.type === 'success' ? 'status' : 'alert'}
            >
              {notice.text}{' '}
              {notice.type === 'success' && <Link to="/my-tickets" className="link-blue">View My Tickets</Link>}
            </p>
          )}

          <button
            type="button"
            className="btn btn-wide"
            disabled={soldOut || busy || notStudent}
            onClick={handleRegister}
          >
            {soldOut ? 'Sold Out' : busy ? 'Registering…' : user ? 'Register Now' : 'Log in to Register'}
          </button>
          {notStudent && <p className="small muted center">Only student accounts can register for events.</p>}
          {event.registrationDeadline && (
            <p className="small muted center">
              Registration closes on {formatShortDate(event.registrationDeadline)}. Your ticket will appear in My Tickets.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export default EventDetails;