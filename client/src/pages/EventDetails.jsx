import { Link, useParams } from 'react-router-dom';
import { mockEvents } from '../api/mockData.js';
import { formatLongDate, formatTime, formatShortDate } from '../utils/format.js';

function EventDetails() {
  const { id } = useParams();
  const event = mockEvents.find((e) => e._id === id); // replaced by an API call in #21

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

  const handleRegister = () => {
    // Connected to the registration API in commit #21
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
            className={`details-banner banner-${event.category.toLowerCase()}`}
            role="img"
            aria-label={`${event.title} event banner`}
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

          <button type="button" className="btn btn-wide" disabled={soldOut} onClick={handleRegister}>
            {soldOut ? 'Sold Out' : 'Register Now'}
          </button>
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