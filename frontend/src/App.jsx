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

  // Admin Forms State
  const [deanName, setDeanName] = useState("");
  const [deanId, setDeanId] = useState("");
  const [deanPassword, setDeanPassword] = useState("");
  const [deanCollege, setDeanCollege] = useState("Computing");

  const [collegeName, setCollegeName] = useState("");
  const [collegeDean, setCollegeDean] = useState("");

  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");

  const [profileName, setProfileName] = useState(user?.full_name || "");
  const [profilePassword, setProfilePassword] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("ethio_uni_user");
    const token = localStorage.getItem("ethio_uni_token");
    if (savedUser && token) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      setProfileName(parsed.full_name || "");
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
        setProfileName(data.user.full_name || "");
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
        body: JSON.stringify({ dean_name: deanName, dean_id: deanId, password: deanPassword, college_name: deanCollege }),
      });
      alert("Dean በተሳካ ሁኔታ ተመዝግቧል!");
      setDeanName(""); setDeanId(""); setDeanPassword(""); setActiveForm("");
    } catch (err) { alert("Dean መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterCollege = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-college", {
        method: "POST",
        body: JSON.stringify({ college_name: collegeName, dean_name: collegeDean }),
      });
      alert("ኮሌጅ በተሳካ ሁኔታ ተመዝግቧል!");
      setCollegeName(""); setCollegeDean(""); setActiveForm("");
    } catch (err) { alert("ኮሌጅ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handlePostNews = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/post-news", {
        method: "POST",
        body: JSON.stringify({ title: newsTitle, content: newsContent, author: user.full_name }),
      });
      alert("ማስታወቂያ በተሳካ ሁኔታ ተለቋል!");
      setNewsTitle(""); setNewsContent(""); setActiveForm("");
    } catch (err) { alert("ማስታወቂያ መልቀቅ አልተቻለም፡ " + err.message); }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/update-profile", {
        method: "PUT",
        body: JSON.stringify({ full_name: profileName, password: profilePassword || undefined, user_id: user.user_id }),
      });
      alert("መረጃዎ በተሳካ ሁኔታ ተስተካክሏል!");
      const updatedUser = { ...user, full_name: profileName };
      localStorage.setItem("ethio_uni_user", JSON.stringify(updatedUser));
      setUser(updatedUser); setProfilePassword(""); setActiveForm("");
    } catch (err) { alert("መረጃ ማስተካከል አልተቻለም፡ " + err.message); }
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

      {/* ... (Home, About, Login, Dashboard pages omitted for brevity) ... */}

      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            <div 
              className="welcome-card" 
              onClick={() => setShowActions(!showActions)}
              style={{ 
                cursor: 'pointer', transition: 'all 0.3s ease', background: 'rgba(6, 21, 46, 0.9)',
                border: '1px solid #38bdf8', boxShadow: '0 0 30px rgba(56, 189, 248, 0.2)',
                borderRadius: '20px', padding: '40px', textAlign: 'center', maxWidth: '800px', margin: '0 auto'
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
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerCollege")}>Register College</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Add News</button>
                      <button className="dash-action-btn" onClick={() => alert("Manage Users")}>Manage Users</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                      <button className="dash-action-btn" onClick={() => alert("Settings")}>Settings</button>
                    </>
                  )}
                  {/* ሌሎች ሚናዎች... */}
                </div>
              )}
            </div>

            {/* Forms */}
            {activeForm === "registerDean" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Dean</h3>
                <form onSubmit={handleRegisterDean} className="admin-form">
                  <input type="text" placeholder="Dean Full Name" value={deanName} onChange={(e) => setDeanName(e.target.value)} required />
                  <input type="text" placeholder="Dean ID (e.g. DEAN001)" value={deanId} onChange={(e) => setDeanId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={deanPassword} onChange={(e) => setDeanPassword(e.target.value)} required />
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

            {activeForm === "registerCollege" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New College</h3>
                <form onSubmit={handleRegisterCollege} className="admin-form">
                  <input type="text" placeholder="College Name" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} required />
                  <input type="text" placeholder="Dean Name" value={collegeDean} onChange={(e) => setCollegeDean(e.target.value)} required />
                  <button type="submit" className="btn-admin">Register College</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "postNews" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Post an Announcement</h3>
                <form onSubmit={handlePostNews} className="admin-form">
                  <input type="text" placeholder="News Title" value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} required />
                  <textarea placeholder="News Content" value={newsContent} onChange={(e) => setNewsContent(e.target.value)} required rows="4"></textarea>
                  <button type="submit" className="btn-admin">Post News</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "editProfile" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Edit Your Profile</h3>
                <form onSubmit={handleUpdateProfile} className="admin-form">
                  <input type="text" placeholder="Full Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
                  <input type="password" placeholder="New Password (leave blank to keep)" value={profilePassword} onChange={(e) => setProfilePassword(e.target.value)} />
                  <button type="submit" className="btn-admin">Update Profile</button>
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