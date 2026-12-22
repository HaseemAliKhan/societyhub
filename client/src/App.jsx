import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Events from './pages/Events.jsx';
import EventDetails from './pages/EventDetails.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import MyTickets from './pages/MyTickets.jsx';
import CreateEvent from './pages/CreateEvent.jsx';
import Societies from './pages/Societies.jsx';
import SocietyDetail from './pages/SocietyDetail.jsx';
import MySociety from './pages/MySociety.jsx';
import NotFound from './pages/NotFound.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Profile from './pages/Profile.jsx';

const Scanner = lazy(() => import('./pages/Scanner.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Attendees = lazy(() => import('./pages/Attendees.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));

function App() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <Header />
      <main id="main">
        <Suspense fallback={<p className="container section muted">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/societies" element={<Societies />} />
            <Route path="/societies/:id" element={<SocietyDetail />} />

            <Route path="/my-tickets" element={<ProtectedRoute roles={['student']}><MyTickets /></ProtectedRoute>} />
            <Route path="/create-event" element={<ProtectedRoute roles={['organizer', 'admin']}><CreateEvent /></ProtectedRoute>} />
            <Route path="/scan" element={<ProtectedRoute roles={['organizer', 'admin']}><Scanner /></ProtectedRoute>} />
            <Route path="/events/:id/attendees" element={<ProtectedRoute roles={['organizer', 'admin']}><Attendees /></ProtectedRoute>} />
            <Route path="/my-society" element={<ProtectedRoute roles={['organizer']}><MySociety /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Admin /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute roles={['organizer', 'admin']}><Dashboard /></ProtectedRoute>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default App;