import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EventCard from '../components/EventCard.jsx';
import api, { errorMessage } from '../api/client.js';
import { CATEGORIES } from '../utils/constants.js';
import { useTitle } from '../utils/useTitle.js';

function Events() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || 'All';
  const key = `${search}|${category}`;
  const [result, setResult] = useState({ key: '', events: [], error: '' });
  useTitle('Events');

  const setParam = (name, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'All') next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  // Search and filtering happen on the server (database query)
  useEffect(() => {
    let ignore = false;
    api
      .get('/events', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          limit: 50,
        },
      })
      .then((res) => { if (!ignore) setResult({ key, events: res.data.events, error: '' }); })
      .catch((err) => { if (!ignore) setResult({ key, events: [], error: errorMessage(err) }); });
    return () => { ignore = true; };
  }, [search, category, key]);

  const loading = result.key !== key;
  const shown = result.events;

  return (
    <div className="container section">
      <h1 className="page-title">Events</h1>
      <p className="muted">Browse upcoming society events and register for a seat.</p>

      <div className="search-form search-form-light" role="search">
        <label htmlFor="events-search" className="sr-only">Search events</label>
        <input
          id="events-search"
          type="search"
          placeholder="Search events, societies or venues…"
          value={search}
          onChange={(e) => setParam('search', e.target.value)}
        />
      </div>

      <div className="chips" role="group" aria-label="Filter by category">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip${category === c ? ' chip-active' : ''}`}
            aria-pressed={category === c}
            onClick={() => setParam('category', c)}
          >
            {c}
          </button>
        ))}
      </div>

      {result.error && <p className="form-error" role="alert">{result.error}</p>}

      <p className="muted" aria-live="polite">
        {loading ? 'Loading events…' : `${shown.length} ${shown.length === 1 ? 'event' : 'events'} found`}
      </p>

      {!loading && shown.length > 0 && (
        <div className="event-grid">
          {shown.map((e) => <EventCard key={e._id} event={e} />)}
        </div>
      )}
      {!loading && !result.error && shown.length === 0 && (
        <p className="empty-state">No events match your search. Try a different keyword or category.</p>
      )}
    </div>
  );
}

export default Events;