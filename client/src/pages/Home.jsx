import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import EventCard from "../components/EventCard.jsx";
import api from "../api/client.js";
import { CATEGORIES } from "../utils/constants.js";
import { useTitle } from '../utils/useTitle.js';

function Home() {
  const [active, setActive] = useState("All");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const [events, setEvents] = useState(null); // null = still loading
  useTitle('Home');

  useEffect(() => {
    api
      .get("/events", { params: { limit: 50 } })
      .then((res) => setEvents(res.data.events))
      .catch(() => setEvents([]));
  }, []);

  const list = events || [];
  const shown = (
    active === "All" ? list : list.filter((e) => e.category === active)
  ).slice(0, 4);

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
          <p>
            Browse talks, workshops, competitions and socials from every
            university society.
          </p>
          <form className="search-form" onSubmit={onSearch} role="search">
            <label htmlFor="home-search" className="sr-only">
              Search events
            </label>
            <input
              id="home-search"
              type="search"
              placeholder="Search events, societies or keywords…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn">
              Search
            </button>
          </form>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Upcoming Events</h2>
          <Link to="/events" className="link-blue">
            View all events →
          </Link>
        </div>

        <div className="chips" role="group" aria-label="Filter by category">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip${active === c ? " chip-active" : ""}`}
              aria-pressed={active === c}
              onClick={() => setActive(c)}
            >
              {c}
            </button>
          ))}
        </div>

        {events === null ? (
          <p className="muted">Loading events…</p>
        ) : shown.length > 0 ? (
          <div className="event-grid">
            {shown.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        ) : (
          <p className="empty-state">
            No upcoming events in this category yet.
          </p>
        )}
      </section>
    </>
  );
}

export default Home;
