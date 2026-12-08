import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const categories = ['All', 'Academic', 'Tech', 'Sports', 'Cultural', 'Arts', 'Workshops'];

// Temporary mock data. Replaced by API data in commit #21.
const mockEvents = [
  { id: 1, category: 'Tech', title: 'Tech Talk: Intro to AI', date: 'Fri, 11 Dec · 5:00 PM', venue: 'Main Auditorium, Block A' },
  { id: 2, category: 'Academic', title: 'Inter Society Debate Night', date: 'Sat, 12 Dec · 6:30 PM', venue: 'Seminar Hall B' },
  { id: 3, category: 'Arts', title: 'Photography Walk', date: 'Sun, 13 Dec · 9:00 AM', venue: 'Campus Gardens' },
  { id: 4, category: 'Sports', title: 'Annual Sports Gala', date: 'Wed, 16 Dec · 3:00 PM', venue: 'Sports Complex' },
];

function Home() {
  const [active, setActive] = useState('All');
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const shown = active === 'All' ? mockEvents : mockEvents.filter((e) => e.category === active);

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/events?search=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <span className="hero-tag">Discover. Connect. Participate.</span>
          <h1>Find your next campus experience</h1>
          <p>Browse talks, workshops, competitions and socials from every university society.</p>
          <form className="search-form" onSubmit={onSearch} role="search">
            <label htmlFor="home-search" className="sr-only">Search events</label>
            <input
              id="home-search"
              type="search"
              placeholder="Search events, societies or keywords…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn">Search</button>
          </form>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Upcoming Events</h2>
          <Link to="/events" className="link-blue">View all events →</Link>
        </div>

        <div className="chips" role="group" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip${active === c ? ' chip-active' : ''}`}
              aria-pressed={active === c}
              onClick={() => setActive(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="event-grid">
          {shown.map((e) => (
            <article key={e.id} className="event-card">
              <div className={`event-banner banner-${e.category.toLowerCase()}`}>
                <span className="badge">{e.category}</span>
              </div>
              <div className="event-body">
                <h3>{e.title}</h3>
                <p className="muted">{e.date}</p>
                <p className="muted">{e.venue}</p>
                <Link to={`/events/${e.id}`} className="btn btn-outline btn-block">View Details</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export default Home;