import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { formatShortDate } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useTitle('Dashboard');

  useEffect(() => {
    api.get('/events/mine/summary')
      .then((res) => setData(res.data))
      .catch((err) => { setError(errorMessage(err)); setData({ items: [], totals: null }); });
  }, []);

  if (data === null) return <p className="container section muted">Loading…</p>;
  const { items, totals } = data;

  return (
    <div className="container section">
      <h1 className="page-title">Dashboard</h1>
      <p className="muted">Registrations and attendance for the events you organize.</p>
      {error && <p className="form-error" role="alert">{error}</p>}

      {totals && (
        <div className="stat-row">
          <div className="stat"><strong>{totals.events}</strong><span>Events</span></div>
          <div className="stat"><strong>{totals.registered}</strong><span>Registrations</span></div>
          <div className="stat"><strong>{totals.attended}</strong><span>Attended</span></div>
          <div className="stat"><strong>{totals.attendanceRate}%</strong><span>Attendance rate</span></div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="empty-state">No events yet. <Link to="/create-event" className="link-blue">Create one</Link>.</p>
      ) : (
        <ul className="chart-list">
          {items.map((e) => {
            const fill = pct(e.registered, e.capacity);
            const turnout = pct(e.attended, e.registered);
            return (
              <li key={e._id} className="card chart-item">
                <div className="chart-head">
                  <Link to={`/events/${e._id}/attendees`} className="link-blue">{e.title}</Link>
                  <span className="muted">{formatShortDate(e.date)}</span>
                </div>

                <div className="chart-row">
                  <span className="small">Registered {e.registered} / {e.capacity}</span>
                  <div className="bar" role="progressbar" aria-label={`${e.title} registrations`}
                    aria-valuemin={0} aria-valuemax={100} aria-valuenow={fill}>
                    <div className="bar-fill" style={{ width: `${fill}%` }} />
                  </div>
                </div>

                <div className="chart-row">
                  <span className="small">Attended {e.attended} / {e.registered} ({turnout}%)</span>
                  <div className="bar" role="progressbar" aria-label={`${e.title} attendance`}
                    aria-valuemin={0} aria-valuemax={100} aria-valuenow={turnout}>
                    <div className="bar-fill bar-fill-green" style={{ width: `${turnout}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default Dashboard;