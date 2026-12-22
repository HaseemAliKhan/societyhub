import { Link } from 'react-router-dom';
import { formatEventDate } from '../utils/format.js';

function EventCard({ event }) {
  return (
    <article className="event-card">
      <div
        className={`event-banner banner-${event.category.toLowerCase()}${event.posterUrl ? ' has-poster' : ''}`}
        style={event.posterUrl ? { backgroundImage: `url(${event.posterUrl})` } : undefined}
      >
        <span className="badge">{event.category}</span>
      </div>
      <div className="event-body">
        <h3>{event.title}</h3>
        <p className="muted">{event.society}</p>
        <p className="muted">{formatEventDate(event.date)}</p>
        <p className="muted">{event.venue}</p>
        <Link
          to={`/events/${event._id}`}
          className="btn btn-outline btn-block"
          aria-label={`View details for ${event.title}`}
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

export default EventCard;