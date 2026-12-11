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
  
  // Dashboard States
  const [adminTab, setAdminTab] = useState("overview");
  const [deanTab, setDeanTab] = useState("overview");
  
  // Shared Forms State
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [profileName, setProfileName] = useState(user?.full_name || "");
  const [profilePassword, setProfilePassword] = useState("");
  
  // Dean Specific States
  const [headName, setHeadName] = useState("");
  const [headDept, setHeadDept] = useState("");
  const [headId, setHeadId] = useState("");
  const [headPassword, setHeadPassword] = useState("");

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
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/update-profile", {
        method: "PUT",
        body: JSON.stringify({ full_name: profileName, password: profilePassword || undefined }),
      });
      alert("መረጃዎ በተሳካ ሁኔታ ተስተካክሏል!");
      
      const updatedUser = { ...user, full_name: profileName };
      localStorage.setItem("ethio_uni_user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setProfilePassword("");
    } catch (err) {
      alert("መረጃ ማስተካከል አልተቻለም፡ " + err.message);
    }
  };

  const handleAddNews = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/news", {
        method: "POST",
        body: JSON.stringify({ title: newsTitle, content: newsContent, author: user.full_name }),
      });
      alert("ማስታወቂያ በተሳካ ሁኔታ ተለቋል!");
      setNewsTitle("");
      setNewsContent("");
    } catch (err) {
      alert("ማስታወቂያ መልቀቅ አልተቻለም፡ " + err.message);
    }
  };

  const handleRegisterHead = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-head", {
        method: "POST",
        body: JSON.stringify({ head_name: headName, department: headDept, head_id: headId, password: headPassword }),
      });
      alert("የዲፓርትመንት ኃላፊ በተሳካ ሁኔታ ተመዝግቧል!");
      setHeadName("");
      setHeadDept("");
      setHeadId("");
      setHeadPassword("");
    } catch (err) {
      alert("ኃላፊ መመዝገብ አልተቻለም፡ " + err.message);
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

      {/* Home, About, Login Pages omitted for brevity, they remain same as before */}

      {/* --- የዳሽቦርድ ገጽ --- */}
      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            
            <div className="dashboard-header">
              <h1 style={{ color: '#facc15', fontSize: '32px', marginBottom: '10px' }}>
                እንኳን ደህና መጡ {user.full_name || "ተጠቃሚ"}
              </h1>
              <h2 style={{ color: '#38bdf8', fontSize: '20px', fontWeight: 'normal', marginBottom: '30px' }}>
                ሚናዎ፡ {user.role ? user.role.toUpperCase() : "STUDENT"}
              </h2>
            </div>

            {/* Admin Dashboard */}
            {user.role === "admin" && (
              <div className="admin-dashboard">
                <div className="admin-tabs">
                  <button className={adminTab === "overview" ? "tab active" : "tab"} onClick={() => setAdminTab("overview")}>Overview</button>
                  <button className={adminTab === "register" ? "tab active" : "tab"} onClick={() => setAdminTab("register")}>Register Dean</button>
                  <button className={adminTab === "college" ? "tab active" : "tab"} onClick={() => setAdminTab("college")}>Register College</button>
                  <button className={adminTab === "news" ? "tab active" : "tab"} onClick={() => setAdminTab("news")}>Add News</button>
                  <button className={adminTab === "manage" ? "tab active" : "tab"} onClick={() => setAdminTab("manage")}>Manage Users</button>
                  <button className={adminTab === "profile" ? "tab active" : "tab"} onClick={() => setAdminTab("profile")}>Edit Profile</button>
                  <button className={adminTab === "settings" ? "tab active" : "tab"} onClick={() => setAdminTab("settings")}>Settings</button>
                </div>

                <div className="admin-content">
                  {adminTab === "overview" && (
                    <div className="admin-card">
                      <h3>System Overview</h3>
                      <p>Welcome to the Admin Dashboard. Here you can manage all system operations.</p>
                    </div>
                  )}
                  {adminTab === "register" && (
                    <div className="admin-card">
                      <h3>Register a Dean</h3>
                      <form className="admin-form">
                        <input type="text" placeholder="Dean Full Name" />
                        <input type="text" placeholder="Dean ID" />
                        <input type="password" placeholder="Password" />
                        <select>
                          <option value="Computing">College of Computing</option>
                          <option value="Engineering">College of Engineering</option>
                        </select>
                        <button type="submit" className="btn-admin">Register Dean</button>
                      </form>
                    </div>
                  )}
                  {adminTab === "news" && (
                    <div className="admin-card">
                      <h3>Add News</h3>
                      <form onSubmit={handleAddNews} className="admin-form">
                        <input type="text" placeholder="News Title" value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} required />
                        <textarea placeholder="News Content" value={newsContent} onChange={(e) => setNewsContent(e.target.value)} required rows="4"></textarea>
                        <button type="submit" className="btn-admin">Publish News</button>
                      </form>
                    </div>
                  )}
                  {adminTab === "profile" && (
                    <div className="admin-card">
                      <h3>Edit Profile</h3>
                      <form onSubmit={handleUpdateProfile} className="admin-form">
                        <input type="text" placeholder="Full Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
                        <input type="password" placeholder="New Password (leave blank to keep)" value={profilePassword} onChange={(e) => setProfilePassword(e.target.value)} />
                        <button type="submit" className="btn-admin">Update Profile</button>
                      </form>
                    </div>
                  )}
                  {/* Add other admin tabs similarly */}
                </div>
              </div>
            )}

            {/* Dean Dashboard */}
            {user.role === "dean" && (
              <div className="admin-dashboard">
                <div className="admin-tabs">
                  <button className={deanTab === "overview" ? "tab active" : "tab"} onClick={() => setDeanTab("overview")}>College Overview</button>
                  <button className={deanTab === "register" ? "tab active" : "tab"} onClick={() => setDeanTab("register")}>Register Head</button>
                  <button className={deanTab === "manage" ? "tab active" : "tab"} onClick={() => setDeanTab("manage")}>Manage Heads</button>
                  <button className={deanTab === "news" ? "tab active" : "tab"} onClick={() => setDeanTab("news")}>Post Announcement</button>
                  <button className={deanTab === "profile" ? "tab active" : "tab"} onClick={() => setDeanTab("profile")}>Edit Profile</button>
                </div>

                <div className="admin-content">
                  {deanTab === "overview" && (
                    <div className="admin-card">
                      <h3>College Overview</h3>
                      <p>የኮሌጅዎ አጠቃላይ ስታቲስቲክስ እዚህ ይታያል። (በቅርቡ ይመጣል)</p>
                    </div>
                  )}
                  {deanTab === "register" && (
                    <div className="admin-card">
                      <h3>Register Department Head</h3>
                      <form onSubmit={handleRegisterHead} className="admin-form">
                        <input type="text" placeholder="Head Full Name" value={headName} onChange={(e) => setHeadName(e.target.value)} required />
                        <input type="text" placeholder="Department" value={headDept} onChange={(e) => setHeadDept(e.target.value)} required />
                        <input type="text" placeholder="Head ID" value={headId} onChange={(e) => setHeadId(e.target.value)} required />
                        <input type="password" placeholder="Password" value={headPassword} onChange={(e) => setHeadPassword(e.target.value)} required />
                        <button type="submit" className="btn-admin">Register Head</button>
                      </form>
                    </div>
                  )}
                  {deanTab === "news" && (
                    <div className="admin-card">
                      <h3>Post Announcement</h3>
                      <form onSubmit={handleAddNews} className="admin-form">
                        <input type="text" placeholder="Title" value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} required />
                        <textarea placeholder="Content" value={newsContent} onChange={(e) => setNewsContent(e.target.value)} required rows="4"></textarea>
                        <button type="submit" className="btn-admin">Post</button>
                      </form>
                    </div>
                  )}
                  {deanTab === "profile" && (
                    <div className="admin-card">
                      <h3>Edit Profile</h3>
                      <form onSubmit={handleUpdateProfile} className="admin-form">
                        <input type="text" placeholder="Full Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
                        <input type="password" placeholder="New Password" value={profilePassword} onChange={(e) => setProfilePassword(e.target.value)} />
                        <button type="submit" className="btn-admin">Update Profile</button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Other Roles */}
            {user.role !== "admin" && user.role !== "dean" && (
              <div className="role-dashboard">
                <button className="dash-action-btn">My Dashboard</button>
                <button className="dash-action-btn">View Data</button>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;