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

      {page === "home" && (
        <div className="home-container">
          <h1>Welcome to Injibara University</h1>
          <p>Ethio Uni Hub is your gateway to academic services, AI assistance, and course management.</p>
        </div>
      )}

      {page === "about" && (
        <div className="home-container">
          <h1>About INU</h1>
          <p>Injibara University is a public higher education institution in Injibara, Awi Zone, Amhara Region, Ethiopia, dedicated to quality teaching, research, and digital student services.</p>
        </div>
      )}

      {page === "login" && (
        <div className="login-container">
          <div className="login-card">
            <h2>Welcome Back</h2>
            <p className="subtitle">Sign in to your INU Hub account</p>
            <form onSubmit={handleLogin}>
              {error && <div className="error-text">{error}</div>}
              <div className="form-group">
                <label>Student ID / Staff Code</label>
                <input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. STU001" required />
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

      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            
            <div className="dash-header">
              <span style={{color: '#38bdf8', fontSize: '12px', fontWeight: 'bold', letterSpacing: '2px'}}>ROLE: {user.role.toUpperCase()} PORTAL</span>
              <h1>Student Academic Portal</h1>
              <div className="user-info">
                {user.full_name} • {user.institution_id} • Year 1 / Sem 1
              </div>
            </div>

            <div className="dash-tabs">
              <button className="dash-tab-btn active">ውጤት መመልከት</button>
              <button className="dash-tab-btn">AI ካርታ</button>
              <button className="dash-tab-btn">የኮርስ ቻርት</button>
              <button className="dash-tab-btn">ኮርሶች መዝገብ</button>
              <button className="dash-tab-btn">Telegram Bot (@ethio_uni_hub_1483_bot)</button>
            </div>

            <div className="dash-section" style={{ marginBottom: '40px' }}>
              <h2>Campus AI</h2>
              <p className="empty-state">እንኳን ደህና መጡ ወደ INU CHAT BOT</p>
            </div>

            <div className="dash-section">
              <h2>Semester Results</h2>
              <p className="empty-state">Grades have not been released yet.</p>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default App;