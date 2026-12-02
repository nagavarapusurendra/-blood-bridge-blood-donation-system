import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import DonorSearch from "./pages/DonorSearch";
import DonorDashboard from "./pages/DonorDashboard";
import RecipientDashboard from "./pages/RecipientDashboard";

import "./App.css";

// HOME PAGE
function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app">
      <header className="navbar">
        <Link to="/" className="logo" onClick={closeMenu}>
          <span className="logo-icon">♥</span>
          <span>
            Blood <span className="logo-highlight">Bridge</span>
          </span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          ☰
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <Link to="/" onClick={closeMenu}>
            Home
          </Link>

          <a href="#about" onClick={closeMenu}>
            About
          </a>

          <a href="#how-it-works" onClick={closeMenu}>
            How It Works
          </a>

          <Link to="/search-donors" onClick={closeMenu}>
            Find Donors
          </Link>

          <Link to="/login" onClick={closeMenu}>
            Login
          </Link>

          <Link to="/register" onClick={closeMenu}>
            Register
          </Link>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">🩸 EVERY DROP COUNTS</span>

            <h1>
              Your Blood Can Be
              <span> Someone's Second Chance.</span>
            </h1>

            <p>
              Blood Bridge connects blood donors with people who need them.
              Together, we can make finding blood simpler, faster, and
              more accessible.
            </p>

            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary btn-large">
                ♥ Become a Donor
              </Link>

              <Link to="/search-donors" className="btn btn-light btn-large">
                Find Blood →
              </Link>
            </div>

            <div className="hero-note">
              <span className="status-dot"></span>
              Every donor has the power to save lives.
            </div>
          </div>

          <div className="hero-visual">
            <div className="circle circle-back"></div>

            <div className="circle circle-front">
              <div className="heart-symbol">♥</div>

              <div className="visual-label">
                GIVE BLOOD
                <br />
                GIVE LIFE
              </div>
            </div>

            <div className="floating-card card-top">
              <span className="card-icon">♥</span>
              <div>
                <strong>Be a Hero</strong>
                <small>Donate blood, save lives</small>
              </div>
            </div>

            <div className="floating-card card-bottom">
              <span className="online-dot"></span>
              <div>
                <strong>One Donation</strong>
                <small>Can make a difference</small>
              </div>
            </div>
          </div>
        </section>

        <section className="features" id="about">
          <div className="section-heading">
            <span className="eyebrow">WHY BLOOD BRIDGE?</span>

            <h2>
              Making Blood Donation <span>Simple</span>
            </h2>

            <p>
              A connected community can make a meaningful difference
              when blood is needed.
            </p>
          </div>

          <div className="feature-grid">
            <article className="feature-card">
              <div className="feature-icon">🩸</div>
              <h3>Find Donors</h3>
              <p>Search registered donors by blood group and location.</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">🤝</div>
              <h3>Connect Easily</h3>
              <p>
                Contact available donors using appropriate contact
                options with their consent.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">📋</div>
              <h3>Manage Requests</h3>
              <p>
                Create blood requests and keep track of their status.
              </p>
            </article>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow">HOW IT WORKS</span>

            <h2>
              Three Steps to <span>Make a Difference</span>
            </h2>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <span className="step-number">01</span>
              <h3>Create an Account</h3>
              <p>Register as a blood donor or someone looking for blood.</p>
            </div>

            <div className="step-card">
              <span className="step-number">02</span>
              <h3>Find a Connection</h3>
              <p>Search for donors by blood group and location.</p>
            </div>

            <div className="step-card">
              <span className="step-number">03</span>
              <h3>Reach Out</h3>
              <p>
                Contact a donor through appropriate communication channels.
              </p>
            </div>
          </div>
        </section>

        <section className="donate-banner" id="donate">
          <div>
            <span className="eyebrow">BE SOMEONE'S HERO</span>

            <h2>Your decision to donate can make a difference.</h2>

            <p>
              Join Blood Bridge and help make blood donation more accessible.
            </p>
          </div>

          <Link to="/register" className="btn btn-white btn-large">
            Join as a Donor →
          </Link>
        </section>
      </main>

      <footer className="footer" id="contact">
        <Link to="/" className="logo footer-logo">
          <span className="logo-icon">♥</span>
          <span>
            Blood <span className="logo-highlight">Bridge</span>
          </span>
        </Link>

        <p>Connecting donors. Building bridges. Supporting lives.</p>

        <p className="footer-small">
          Blood Bridge — Smart Blood Donation Management System
          <br />
          A student project
        </p>
      </footer>
    </div>
  );
}

// APPLICATION ROUTES
function AppRoutes() {
  const location = useLocation();

  return (
    <Routes location={location}>
      <Route path="/" element={<Home />} />

      <Route path="/register" element={<Register />} />

      <Route path="/login" element={<Login />} />

      <Route path="/search-donors" element={<DonorSearch />} />

      <Route path="/donor-dashboard" element={<DonorDashboard />} />

      <Route path="/recipient-dashboard" element={<RecipientDashboard />} />

      <Route
        path="*"
        element={
          <div style={{ textAlign: "center", padding: "60px" }}>
            <h1>404 - Page Not Found</h1>
            <Link to="/">Return to Home</Link>
          </div>
        }
      />
    </Routes>
  );
}

// MAIN APPLICATION
function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;