import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

export function SocietyAvatar({ society, size = 48 }) {
  return society.logoUrl ? (
    <img src={society.logoUrl} alt="" className="soc-avatar" style={{ width: size, height: size }} />
  ) : (
    <div className="soc-avatar soc-avatar-text" style={{ width: size, height: size }} aria-hidden="true">
      {society.name.charAt(0).toUpperCase()}
    </div>
  );
}

function Societies() {
  const [search, setSearch] = useState('');
  const [result, setResult] = useState({ key: null, list: [], error: '' });
  useTitle('Societies');

  useEffect(() => {
    let ignore = false;
    api.get('/societies', { params: { search: search.trim() || undefined } })
      .then((res) => { if (!ignore) setResult({ key: search, list: res.data, error: '' }); })
      .catch((err) => { if (!ignore) setResult({ key: search, list: [], error: errorMessage(err) }); });
    return () => { ignore = true; };
  }, [search]);

  const loading = result.key !== search;

  return (
    <div className="container section">
      <h1 className="page-title">Societies</h1>
      <p className="muted">Approved societies on campus and what they are organizing.</p>

      <div className="search-form search-form-light" role="search">
        <label htmlFor="soc-search" className="sr-only">Search societies</label>
        <input id="soc-search" type="search" placeholder="Search societies…"
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {result.error && <p className="form-error" role="alert">{result.error}</p>}
      <p className="muted" aria-live="polite">
        {loading ? 'Loading societies…' : `${result.list.length} ${result.list.length === 1 ? 'society' : 'societies'} found`}
      </p>

      {!loading && result.list.length > 0 && (
        <div className="society-grid">
          {result.list.map((s) => (
            <article key={s._id} className="card society-card">
              <SocietyAvatar society={s} />
              <h2>{s.name}</h2>
              <p className="muted society-desc">{s.description || 'No description yet.'}</p>
              <p className="small muted">{s.upcomingCount} upcoming {s.upcomingCount === 1 ? 'event' : 'events'}</p>
              <Link to={`/societies/${s._id}`} className="btn btn-outline btn-block"
                aria-label={`View ${s.name}`}>View Society</Link>
            </article>
          ))}
        </div>
      )}
      {!loading && !result.error && result.list.length === 0 && (
        <p className="empty-state">No society matches your search.</p>
      )}
    </div>
  );
}

export default Societies;