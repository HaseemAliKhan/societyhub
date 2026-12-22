import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TicketCard from '../components/TicketCard.jsx';
import Modal from '../components/Modal.jsx';
import api, { errorMessage } from '../api/client.js';
import { formatLongDate, formatTime } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

const FILTERS = ['All', 'Upcoming', 'Past'];

function MyTickets() {
  const [tickets, setTickets] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [viewing, setViewing] = useState(null);
  const [cancellingId, setCancellingId] = useState('');
  useTitle('My Tickets');

  useEffect(() => {
    api.get('/registrations/mine')
      .then((res) => setTickets(res.data.filter((t) => t.event)))
      .catch((err) => { setError(errorMessage(err)); setTickets([]); });
  }, []);

  const list = tickets || [];
  const isUpcoming = (t) => new Date(t.event.date) >= new Date();
  const counts = {
    All: list.length,
    Upcoming: list.filter(isUpcoming).length,
    Past: list.filter((t) => !isUpcoming(t)).length,
  };
  const shown = list.filter((t) =>
    filter === 'All' ? true : filter === 'Upcoming' ? isUpcoming(t) : !isUpcoming(t)
  );

  const onCancel = async (ticket) => {
    if (!window.confirm(`Cancel your registration for ${ticket.event.title}?`)) return;
    setCancellingId(ticket._id);
    setError('');
    try {
      await api.patch(`/registrations/${ticket._id}/cancel`);
      setTickets((all) =>
        all.map((t) => (t._id === ticket._id ? { ...t, status: 'cancelled', qr: null } : t))
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="container section">
      <h1 className="page-title">My Tickets</h1>
      <p className="muted">Your registered events and tickets. Show the QR code at the venue entrance.</p>

      <div className="chips" role="group" aria-label="Filter tickets">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip${filter === f ? ' chip-active' : ''}`}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
          >
            {f} ({counts[f]})
          </button>
        ))}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {tickets === null ? (
        <p className="muted">Loading tickets…</p>
      ) : shown.length > 0 ? (
        <div className="ticket-list">
          {shown.map((t) => (
            <TicketCard
              key={t._id}
              ticket={t}
              onView={setViewing}
              onCancel={onCancel}
              cancelling={cancellingId === t._id}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No tickets here yet.</p>
          <Link to="/events" className="btn btn-block">Browse events</Link>
        </div>
      )}

      {viewing && (
        <Modal title="Your ticket" onClose={() => setViewing(null)}>
          <div className="modal-head">
            <h2>Your Ticket</h2>
            <span className={`status status-${viewing.status}`}>{viewing.status}</span>
          </div>
          <img src={viewing.qr} alt={`QR code for ${viewing.event.title}`} className="modal-qr" width="220" height="220" />
          <h3 className="modal-title">{viewing.event.title}</h3>
          <dl className="modal-details">
            <div><dt>Date</dt><dd>{formatLongDate(viewing.event.date)} · {formatTime(viewing.event.date)}</dd></div>
            <div><dt>Venue</dt><dd>{viewing.event.venue}</dd></div>
            <div><dt>Society</dt><dd>{viewing.event.society}</dd></div>
            <div><dt>Ticket ID</dt><dd>{viewing.ticketId}</dd></div>
          </dl>
        </Modal>
      )}
    </div>
  );
}

export default MyTickets;