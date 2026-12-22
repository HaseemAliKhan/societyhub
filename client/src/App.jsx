import { Routes, Route } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import Events from "./pages/Events.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import MyTickets from "./pages/MyTickets.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import CreateEvent from "./pages/CreateEvent.jsx";
import NotFound from "./pages/NotFound.jsx";
import Scanner from "./pages/Scanner.jsx";
import Attendees from "./pages/Attendees.jsx";
import Societies from "./pages/Societies.jsx";
import SocietyDetail from "./pages/SocietyDetail.jsx";
import Admin from './pages/Admin.jsx';
import MySociety from './pages/MySociety.jsx';

function App() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/my-tickets"
            element={
              <ProtectedRoute roles={["student"]}>
                <MyTickets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-event"
            element={
              <ProtectedRoute roles={["organizer", "admin"]}>
                <CreateEvent />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
          <Route
            path="/scan"
            element={
              <ProtectedRoute roles={["organizer", "admin"]}>
                <Scanner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/attendees"
            element={
              <ProtectedRoute roles={["organizer", "admin"]}>
                <Attendees />
              </ProtectedRoute>
            }
          />
          <Route path="/societies" element={<Societies />} />
          <Route path="/societies/:id" element={<SocietyDetail />} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Admin /></ProtectedRoute>} />
        </Routes>
        <Route path="/my-society" element={<ProtectedRoute roles={['organizer']}><MySociety /></ProtectedRoute>} />
      </main>
      <Footer />
    </>
  );
}

export default App;
