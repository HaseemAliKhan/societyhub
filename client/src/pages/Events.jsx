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
  const society = params.get('society') || '';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const sort = params.get('sort') || 'date';
  const key = [search, category, society, from, to, sort].join('|');

  const [societies, setSocieties] = useState([]);
  const [result, setResult] = useState({ key: null, events: [], error: '' });
  useTitle('Events');

  const setParam = (name, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'All' && !(name === 'sort' && value === 'date')) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    api.get('/societies').then((res) => setSocieties(res.data)).catch(() => setSocieties([]));
  }, []);

  // Every filter is applied by the server (database query)
  useEffect(() => {
    let ignore = false;
    api
      .get('/events', {
        params: {
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          society: society || undefined,
          from: from || undefined,
          to: to || undefined,
          sort,
          limit: 50,
        },
      })
      .then((res) => { if (!ignore) setResult({ key, events: res.data.events, error: '' }); })
      .catch((err) => { if (!ignore) setResult({ key, events: [], error: errorMessage(err) }); });
    return () => { ignore = true; };
  }, [search, category, society, from, to, sort, key]);

  const loading = result.key !== key;
  const shown = result.events;
  const filtered = search || category !== 'All' || society || from || to || sort !== 'date';

  return (
    <div className="container section">
      <h1 className="page-title">Events</h1>
      <p className="muted">Browse upcoming society events and register for a seat.</p>

      <div className="search-form search-form-light" role="search">
        <label htmlFor="events-search" className="sr-only">Search events</label>
        <input id="events-search" type="search" placeholder="Search events, societies or venues…"
          value={search} onChange={(e) => setParam('search', e.target.value)} />
      </div>

      <div className="chips" role="group" aria-label="Filter by category">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className={`chip${category === c ? ' chip-active' : ''}`}
            aria-pressed={category === c} onClick={() => setParam('category', c)}>{c}</button>
        ))}
      </div>

      <div className="filter-row">
        <div>
          <label htmlFor="f-society">Society</label>
          <select id="f-society" value={society} onChange={(e) => setParam('society', e.target.value)}>
            <option value="">All societies</option>
            {societies.map((s) => <option key={s._id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-from">From</label>
          <input id="f-from" type="date" value={from} max={to || undefined} onChange={(e) => setParam('from', e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-to">To</label>
          <input id="f-to" type="date" value={to} min={from || undefined} onChange={(e) => setParam('to', e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-sort">Sort by</label>
          <select id="f-sort" value={sort} onChange={(e) => setParam('sort', e.target.value)}>
            <option value="date">Soonest first</option>
            <option value="newest">Newly added</option>
            <option value="popular">Most popular</option>
          </select>
        </div>
        {filtered && (
          <button type="button" className="btn btn-outline" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
        )}
      </div>

      {result.error && <p className="form-error" role="alert">{result.error}</p>}

      <p className="muted" aria-live="polite">
        {loading ? 'Loading events…' : `${shown.length} ${shown.length === 1 ? 'event' : 'events'} found`}
      </p>

      {!loading && shown.length > 0 && (
        <div className="event-grid">{shown.map((e) => <EventCard key={e._id} event={e} />)}</div>
      )}
      {!loading && !result.error && shown.length === 0 && (
        <p className="empty-state">No events match your filters. Try different keywords or dates.</p>
      )}
    </div>
  );
}

export default Events;