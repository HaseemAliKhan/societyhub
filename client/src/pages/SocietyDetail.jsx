import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client.js';
import EventCard from '../components/EventCard.jsx';
import { SocietyAvatar } from './Societies.jsx';
import { formatShortDate } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

function SocietyDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ id: '', data: null });
  useTitle(state.data?.society.name);

  useEffect(() => {
    let ignore = false;
    api.get(`/societies/${id}`)
      .then((res) => { if (!ignore) setState({ id, data: res.data }); })
      .catch(() => { if (!ignore) setState({ id, data: null }); });
    return () => { ignore = true; };
  }, [id]);

  if (state.id !== id) return <p className="container section muted">Loading…</p>;
  if (!state.data) {
    return (
      <div className="container section">
        <p className="empty-state">Society not found.</p>
        <Link to="/societies" className="btn btn-outline btn-block">Back to societies</Link>
      </div>
    );
  }

  const { society, upcoming, past } = state.data;

  return (
    <div className="container section">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to="/">Home</Link> / <Link to="/societies">Societies</Link> /{' '}
        <span aria-current="page">{society.name}</span>
      </nav>

      <header className="card society-head">
        <SocietyAvatar society={society} size={72} />
        <div>
          <h1 className="details-title">{society.name}</h1>
          <p>{society.description || 'No description yet.'}</p>
          {society.contactEmail && (
            <p className="small muted">Contact: <a href={`mailto:${society.contactEmail}`} className="link-blue">{society.contactEmail}</a></p>
          )}
        </div>
      </header>

      <h2 className="manage-heading society-sub">Upcoming events</h2>
      {upcoming.length > 0 ? (
        <div className="event-grid">{upcoming.map((e) => <EventCard key={e._id} event={e} />)}</div>
      ) : (
        <p className="empty-state">No upcoming events right now.</p>
      )}

      {past.length > 0 && (
        <>
          <h2 className="manage-heading society-sub">Past events</h2>
          <ul className="manage-list">
            {past.map((e) => (
              <li key={e._id} className="manage-item">
                <span>{e.title}</span>
                <span className="muted">{formatShortDate(e.date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default SocietyDetail;