import React, { useState } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState("home");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { institution_id: id, password };
      const data = await apiFetch("/api/login", { method: "POST", body: JSON.stringify(payload) });
      if (data.token) {
        localStorage.setItem("ethio_uni_token", data.token);
        setUser(data.user);
        setPage("dashboard");
      }
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ethio_uni_token");
    setUser(null);
    setPage("home");
  };

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-logo">INU Hub</div>
        <div className="nav-links">
          <button onClick={() => setPage("home")}>Home</button>
          <button onClick={() => setPage("about")}>About</button>
          {!user ? (
            <button className="btn-primary" onClick={() => setPage("login")}>Login</button>
          ) : (
            <>
              <button onClick={() => setPage("dashboard")}>Dashboard</button>
              <button className="btn-logout" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </nav>

      {/* Home Page */}
      {page === "home" && (
        <div className="home-container">
          <h1>Welcome to Injibara University</h1>
          <p>Ethio Uni Hub is your gateway to academic services, AI assistance, and course management.</p>
        </div>
      )}

      {/* About Page */}
      {page === "about" && (
        <div className="home-container">
          <h1>About INU</h1>
          <p>Injibara University is a public higher education institution in Injibara, Awi Zone, Amhara Region, Ethiopia, dedicated to quality teaching, research, and digital student services.</p>
        </div>
      )}

      {/* Login Page */}
      {page === "login" && (
        <div className="login-container">
          <div className="login-card">
            <h2>Welcome Back</h2>
            <p className="subtitle">Sign in to your INU Hub account</p>
            <form onSubmit={handleLogin}>
              {error && <div className="error-text">{error}</div>}
              <div className="form-group">
                <label>Student ID / Staff Code</label>
                <input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. ADMIN001" required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Dashboard Page */}
      {page === "dashboard" && user && (
        <div className="dashboard-container">
          <div className="welcome-card">
            <div className="avatar">{user.full_name?.charAt(0) || "U"}</div>
            <div>
              <h1>Welcome, {user.full_name}</h1>
              <span className="role-badge">{user.role}</span>
            </div>
          </div>
          
          <div className="grid-cards">
            <div className="action-card">
              <h3>Course Registration</h3>
              <p>Register for your upcoming semester courses easily.</p>
            </div>
            <div className="action-card">
              <h3>Check Grades</h3>
              <p>View your mid, assignment, and final exam results.</p>
            </div>
            <div className="action-card">
              <h3>AI Assistant</h3>
              <p>Ask any question about campus life or academics.</p>
            </div>
            <div className="action-card">
              <h3>Telegram Bot</h3>
              <p>Access your results and info via @ethio_uni_hub_1483_bot.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
