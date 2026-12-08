import { useSearchParams } from 'react-router-dom';
import EventCard from '../components/EventCard.jsx';
import { mockEvents } from '../api/mockData.js';
import { CATEGORIES } from '../utils/constants.js';

function Events() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || 'All';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'All') next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Client-side filtering for now. Replaced by a DB-driven API query in #21.
  const q = search.trim().toLowerCase();
  const shown = mockEvents.filter((e) => {
    const matchCategory = category === 'All' || e.category === category;
    const matchText = !q || [e.title, e.society, e.venue].some((f) => f.toLowerCase().includes(q));
    return matchCategory && matchText;
  });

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

      <p className="muted" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'event' : 'events'} found
      </p>

      {shown.length > 0 ? (
        <div className="event-grid">
          {shown.map((e) => (
            <EventCard key={e._id} event={e} />
          ))}
        </div>
      ) : (
        <p className="empty-state">No events match your search. Try a different keyword or category.</p>
      )}
    </div>
  );
}

export default Events;