import React, { useState, useEffect } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState("home");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [activeForm, setActiveForm] = useState("");

  // Dean Form State
  const [deanName, setDeanName] = useState("");
  const [deanId, setDeanId] = useState("");
  const [deanPassword, setDeanPassword] = useState("");
  const [deanCollege, setDeanCollege] = useState("Computing");

  useEffect(() => {
    const savedUser = localStorage.getItem("ethio_uni_user");
    const token = localStorage.getItem("ethio_uni_token");
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
      setPage("dashboard");
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { institution_id: id, password };
      const data = await apiFetch("/api/login", { method: "POST", body: JSON.stringify(payload) });
      if (data.token) {
        localStorage.setItem("ethio_uni_token", data.token);
        localStorage.setItem("ethio_uni_user", JSON.stringify(data.user));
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
    localStorage.removeItem("ethio_uni_user");
    setUser(null);
    setPage("home");
    setShowActions(false);
  };

  const handleRegisterDean = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-dean", {
        method: "POST",
        body: JSON.stringify({
          dean_name: deanName,
          dean_id: deanId,
          password: deanPassword,
          college: deanCollege
        }),
      });
      alert("Dean በተሳካ ሁኔታ ተመዝግቧል!");
      setDeanName("");
      setDeanId("");
      setDeanPassword("");
      setActiveForm("");
    } catch (err) {
      alert("Dean መመዝገብ አልተቻለም፡ " + err.message);
    }
  };

  return (
    <div>
      <nav className="navbar">
        <div className="nav-logo" onClick={() => setPage("home")} style={{ cursor: 'pointer' }}>
          <img src="/injibara-logo.png.jpg" alt="INU Logo" style={{ height: '45px', marginRight: '10px', verticalAlign: 'middle' }} onError={(e) => e.target.style.display = 'none'} />
          INU Hub
        </div>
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

      {/* Home, About, Login Pages omitted for brevity */}

      {/* --- የዳሽቦርድ ገጽ --- */}
      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            
            <div 
              className="welcome-card" 
              onClick={() => setShowActions(!showActions)}
              style={{ 
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: 'rgba(6, 21, 46, 0.9)',
                border: '1px solid #38bdf8',
                boxShadow: '0 0 30px rgba(56, 189, 248, 0.2)',
                borderRadius: '20px',
                padding: '40px',
                textAlign: 'center',
                maxWidth: '800px',
                margin: '0 auto'
              }}
            >
              <h1 style={{ color: '#facc15', fontSize: '32px', marginBottom: '16px' }}>
                እንኳን ደህና መጡ {user.full_name || "ተጠቃሚ"}
              </h1>
              <h2 style={{ color: '#38bdf8', fontSize: '20px', fontWeight: 'normal', marginBottom: showActions ? '30px' : '0' }}>
                ሚናዎ፡ {user.role ? user.role.toUpperCase() : "STUDENT"}
              </h2>
              
              {!showActions && (
                <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '20px' }}>
                  (ተግባራትን ለማየት እዚህ ይጫኑ)
                </p>
              )}
              
              {showActions && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'center' }}>
                  {user.role === "admin" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerDean")}>Register Dean</button>
                      <button className="dash-action-btn" onClick={() => alert("Register College")}>Register College</button>
                      <button className="dash-action-btn" onClick={() => alert("Add News")}>Add News</button>
                      <button className="dash-action-btn" onClick={() => alert("Manage Users")}>Manage Users</button>
                      <button className="dash-action-btn" onClick={() => alert("Edit Profile")}>Edit Profile</button>
                      <button className="dash-action-btn" onClick={() => alert("Settings")}>Settings</button>
                    </>
                  )}
                  {user.role === "dean" && (
                    <>
                      <button className="dash-action-btn" onClick={() => alert("Register Head")}>Register Head</button>
                      <button className="dash-action-btn" onClick={() => alert("Post News")}>Post News</button>
                      <button className="dash-action-btn" onClick={() => alert("Edit Profile")}>Edit Profile</button>
                    </>
                  )}
                  {/* Other roles similarly */}
                </div>
              )}
            </div>

            {/* --- የ Dean መመዝገቢያ ቅጽ (Form) --- */}
            {activeForm === "registerDean" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Dean</h3>
                <form onSubmit={handleRegisterDean} className="admin-form">
                  <input 
                    type="text" 
                    placeholder="Dean Full Name" 
                    value={deanName} 
                    onChange={(e) => setDeanName(e.target.value)} 
                    required 
                  />
                  <input 
                    type="text" 
                    placeholder="Dean ID (e.g. DEAN001)" 
                    value={deanId} 
                    onChange={(e) => setDeanId(e.target.value)} 
                    required 
                  />
                  <input 
                    type="password" 
                    placeholder="Password" 
                    value={deanPassword} 
                    onChange={(e) => setDeanPassword(e.target.value)} 
                    required 
                  />
                  <select value={deanCollege} onChange={(e) => setDeanCollege(e.target.value)}>
                    <option value="Computing">College of Computing</option>
                    <option value="Engineering">College of Engineering</option>
                    <option value="Business">College of Business</option>
                  </select>
                  <button type="submit" className="btn-admin">Register Dean</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;