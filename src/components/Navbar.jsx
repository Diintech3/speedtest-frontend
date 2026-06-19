import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/login"); setMenuOpen(false); };

  const navLink = (path, label) => (
    <Link
      to={path}
      onClick={() => setMenuOpen(false)}
      style={{
        color: location.pathname === path ? "#1a73e8" : "#5f6368",
        textDecoration: "none", fontSize: 14, fontWeight: 500,
        padding: "4px 0", borderBottom: location.pathname === path ? "2px solid #1a73e8" : "2px solid transparent",
        transition: "color 0.15s",
      }}
    >
      {label}
    </Link>
  );

  return (
    <nav style={{ background: "#fff", borderBottom: "1px solid #dadce0", padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>

      {/* Logo */}
      <Link to="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 8 }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="#1a73e8" strokeWidth="2" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="#1a73e8" strokeWidth="1.5" fill="none" />
        </svg>
        <span style={{ fontSize: 15, fontWeight: 500, color: "#202124" }}>SpeedTest</span>
      </Link>

      {/* Desktop links */}
      <div style={{ display: "flex", alignItems: "center", gap: 28 }} className="desktop-nav">
        {navLink("/", "Home")}
        {user && navLink("/dashboard", "Dashboard")}
        {user && navLink("/history", "History")}

        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 13, color: "#80868b" }}>Hi, {user.name?.split(" ")[0]}</span>
            <button onClick={handleLogout} style={{ background: "none", border: "1px solid #dadce0", color: "#5f6368", padding: "6px 16px", borderRadius: 4, fontSize: 13, cursor: "pointer" }}>
              Sign out
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
            <Link to="/login" style={{ textDecoration: "none", color: "#1a73e8", padding: "7px 16px", borderRadius: 4, fontSize: 14, fontWeight: 500 }}>Sign in</Link>
            <Link to="/register" style={{ textDecoration: "none", background: "#1a73e8", color: "#fff", padding: "7px 16px", borderRadius: 4, fontSize: 14, fontWeight: 500 }}>Register</Link>
          </div>
        )}
      </div>

      {/* Mobile hamburger */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        style={{ background: "none", border: "none", cursor: "pointer", display: "none", flexDirection: "column", gap: 4, padding: 4 }}
        className="mobile-menu-btn"
      >
        <span style={{ display: "block", width: 20, height: 2, background: "#5f6368" }} />
        <span style={{ display: "block", width: 20, height: 2, background: "#5f6368" }} />
        <span style={{ display: "block", width: 20, height: 2, background: "#5f6368" }} />
      </button>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div style={{ position: "absolute", top: 56, left: 0, right: 0, background: "#fff", borderBottom: "1px solid #dadce0", padding: "12px 24px", display: "flex", flexDirection: "column", gap: 12, zIndex: 200 }} className="mobile-dropdown">
          <Link to="/" onClick={() => setMenuOpen(false)} style={{ color: "#202124", textDecoration: "none", fontSize: 14 }}>Home</Link>
          {user && <Link to="/dashboard" onClick={() => setMenuOpen(false)} style={{ color: "#202124", textDecoration: "none", fontSize: 14 }}>Dashboard</Link>}
          {user && <Link to="/history" onClick={() => setMenuOpen(false)} style={{ color: "#202124", textDecoration: "none", fontSize: 14 }}>History</Link>}
          {user ? (
            <button onClick={handleLogout} style={{ background: "none", border: "none", color: "#d93025", fontSize: 14, textAlign: "left", cursor: "pointer", padding: 0 }}>Sign out</button>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)} style={{ color: "#1a73e8", textDecoration: "none", fontSize: 14 }}>Sign in</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} style={{ color: "#1a73e8", textDecoration: "none", fontSize: 14 }}>Register</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
