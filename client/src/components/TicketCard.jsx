import { formatEventDate } from '../utils/format.js';

const STATUS_LABEL = { confirmed: 'Confirmed', attended: 'Attended', cancelled: 'Cancelled' };

function TicketCard({ ticket, onView, onCancel, cancelling }) {
  const { event, status } = ticket;
  const upcoming = new Date(event.date) >= new Date();

  return (
    <article className="ticket-card">
      {ticket.qr ? (
        <img src={ticket.qr} alt={`QR code for ${event.title}`} className="ticket-qr" width="96" height="96" />
      ) : (
        <div className="ticket-qr ticket-qr-off" aria-hidden="true">No QR</div>
      )}
      <div className="ticket-info">
        <h3>{event.title}</h3>
        <p className="muted">{event.society}</p>
        <p className="muted">{formatEventDate(event.date)}</p>
        <p className="muted">{event.venue}</p>
        <p className="small muted">Ticket ID: {ticket.ticketId}</p>
      </div>
      <div className="ticket-actions">
        <span className={`status status-${status}`}>{STATUS_LABEL[status]}</span>
        {status !== 'cancelled' && (
          <button type="button" className="btn" onClick={() => onView(ticket)}>View Ticket</button>
        )}
        {status === 'confirmed' && upcoming && (
          <button type="button" className="btn btn-outline" disabled={cancelling} onClick={() => onCancel(ticket)}>
            {cancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}

export default TicketCard;