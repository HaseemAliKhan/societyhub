import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';

function App() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <Header />
      <main id="main" className="container">
        <h1>SocietyHub</h1>
        <p>Discover. Connect. Participate.</p>
      </main>
      <Footer />
    </>
  );
}

export default App;