import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client.js';
import { formatEventDate, formatTime } from '../utils/format.js';
import { useTitle } from '../utils/useTitle.js';

// Spreadsheet-safe CSV cell (also blocks formula injection like =CMD())
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

function Attendees() {
  const { id } = useParams();
  const [data, setData] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  useTitle('Attendees');

  // Load once, then refresh every 10 seconds so the counts stay live
  useEffect(() => {
    let ignore = false;
    const load = () =>
      api.get(`/registrations/event/${id}`)
        .then((res) => { if (!ignore) { setData(res.data); setError(''); } })
        .catch((err) => { if (!ignore) { setError(errorMessage(err)); setData((d) => d || { attendees: [], event: null, checkedIn: 0 }); } });
    load();
    const timer = setInterval(load, 10000);
    return () => { ignore = true; clearInterval(timer); };
  }, [id]);

  const checkIn = async (a) => {
    setBusyId(a._id);
    setError('');
    try {
      const res = await api.patch(`/registrations/${a._id}/checkin`);
      setData((d) => ({
        ...d,
        checkedIn: d.checkedIn + 1,
        attendees: d.attendees.map((x) =>
          x._id === a._id ? { ...x, status: 'attended', checkedInAt: res.data.checkedInAt } : x),
      }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const downloadCsv = () => {
    const rows = [
      ['Name', 'Email', 'Program', 'Batch', 'Ticket ID', 'Status', 'Checked in at'],
      ...data.attendees.map((a) => [
        a.name, a.email, a.program, a.batch, a.ticketId,
        a.status === 'attended' ? 'Attended' : 'Registered (absent)',
        a.checkedInAt ? new Date(a.checkedInAt).toLocaleString('en-GB') : '',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-attendance.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (data === null) return <p className="container section muted">Loading…</p>;

  if (!data.event) {
    return (
      <div className="container section">
        {error && <p className="form-error" role="alert">{error}</p>}
        <Link to="/create-event" className="btn btn-outline btn-block">Back to Manage Events</Link>
      </div>
    );
  }

  const total = data.attendees.length;
  const present = data.checkedIn;
  const percent = total ? Math.round((present / total) * 100) : 0;
  const q = search.trim().toLowerCase();
  const shown = data.attendees.filter(
    (a) => !q || (a.name || '').toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q)
  );

  return (
    <div className="container section">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to="/create-event">Manage Events</Link> / <span aria-current="page">Attendees</span>
      </nav>
      <h1 className="page-title">{data.event.title}</h1>
      <p className="muted">{formatEventDate(data.event.date)} · updates every 10 seconds</p>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><strong>{total}</strong><span>Registered</span></div>
        <div className="stat"><strong>{present}</strong><span>Checked in</span></div>
        <div className="stat"><strong>{total - present}</strong><span>Not yet arrived</span></div>
        <div className="stat"><strong>{percent}%</strong><span>Attendance</span></div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="attendee-tools">
        <div className="search-form search-form-light" role="search">
          <label htmlFor="att-search" className="sr-only">Search attendees</label>
          <input id="att-search" type="search" placeholder="Search by name or email…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button type="button" className="btn btn-outline" disabled={total === 0} onClick={downloadCsv}>
          Download CSV
        </button>
        <Link to="/scan" className="btn">Scan Tickets</Link>
      </div>

      {shown.length === 0 ? (
        <p className="empty-state">{total === 0 ? 'No one has registered yet.' : 'No attendee matches your search.'}</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Program</th>
                <th scope="col">Ticket ID</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a._id}>
                  <td>
                    <strong>{a.name}</strong>
                    <div className="small muted">{a.email}</div>
                  </td>
                  <td>{[a.program, a.batch].filter(Boolean).join(' ') || '-'}</td>
                  <td>{a.ticketId}</td>
                  <td>
                    {a.status === 'attended'
                      ? <span className="status status-attended">Attended {a.checkedInAt && formatTime(a.checkedInAt)}</span>
                      : <span className="status status-confirmed">Registered</span>}
                  </td>
                  <td>
                    {a.status === 'confirmed' && (
                      <button type="button" className="btn btn-outline" disabled={busyId === a._id} onClick={() => checkIn(a)}>
                        {busyId === a._id ? 'Saving…' : 'Check in'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Attendees;