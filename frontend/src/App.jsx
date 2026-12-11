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
  
  // Admin Dashboard States
  const [adminTab, setAdminTab] = useState("overview");
  
  // News State
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  
  // Dean State
  const [deanName, setDeanName] = useState("");
  const [deanCollege, setDeanCollege] = useState("Computing");
  const [deanId, setDeanId] = useState("");
  const [deanPassword, setDeanPassword] = useState("");
  
  // College State
  const [collegeName, setCollegeName] = useState("");
  const [collegeDean, setCollegeDean] = useState("");
  
  // Profile State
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
    setAdminTab("overview");
  };

  // --- Admin Functions ---
  const handleAddNews = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/news", {
        method: "POST",
        body: JSON.stringify({ title: newsTitle, content: newsContent, author: user.full_name }),
      });
      alert("ዜና በተሳካ ሁኔታ ተጨምሯል!");
      setNewsTitle("");
      setNewsContent("");
    } catch (err) {
      alert("ዜና መጨመር አልተቻለም፡ " + err.message);
    }
  };

  const handleRegisterDean = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-dean", {
        method: "POST",
        body: JSON.stringify({ dean_name: deanName, college: deanCollege, dean_id: deanId, password: deanPassword }),
      });
      alert("Dean በተሳካ ሁኔታ ተመዝግቧል!");
      setDeanName("");
      setDeanId("");
      setDeanPassword("");
    } catch (err) {
      alert("Dean መመዝገብ አልተቻለም፡ " + err.message);
    }
  };

  const handleRegisterCollege = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-college", {
        method: "POST",
        body: JSON.stringify({ college_name: collegeName, dean_name: collegeDean }),
      });
      alert("ኮሌጅ በተሳካ ሁኔታ ተመዝግቧል!");
      setCollegeName("");
      setCollegeDean("");
    } catch (err) {
      alert("ኮሌጅ መመዝገብ አልተቻለም፡ " + err.message);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/update-profile", {
        method: "PUT",
        body: JSON.stringify({ full_name: profileName, password: profilePassword || undefined }),
      });
      alert("መረጃዎ በተሳካ ሁኔታ ተስተካክሏል!");
      
      // Update local storage
      const updatedUser = { ...user, full_name: profileName };
      localStorage.setItem("ethio_uni_user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setProfilePassword("");
    } catch (err) {
      alert("መረጃ ማስተካከል አልተቻለም፡ " + err.message);
    }
  };

  const handleRemoveItem = async (itemType, itemId) => {
    if (!window.confirm(`${itemType} ማስወገድ እንደሚፈልጉ እርግጠኛ ነዎት?`)) return;
    try {
      await apiFetch(`/api/remove/${itemType}/${itemId}`, { method: "DELETE" });
      alert(`${itemType} በተሳካ ሁኔታ ተወግዷል!`);
    } catch (err) {
      alert(`${itemType} ማስወገድ አልተቻለም፡ ` + err.message);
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

      {page === "home" && (
        <div className="home-page-wrapper">
          <section className="hero-section">
            <div className="hero-content">
              <h1>Welcome to Injibara University</h1>
              <p>Explore Your Creative Potentials! Your gateway to academic excellence, AI assistance, and digital campus life.</p>
              {!user && (
                <button className="btn-hero" onClick={() => setPage("login")}>Get Started</button>
              )}
            </div>
          </section>

          <section className="gallery-section">
            <h2 className="section-title">Campus Life & Events</h2>
            <div className="gallery-grid">
              <div className="gallery-item">
                <img src="/download.jpg" alt="Main Campus Gate" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">Main Campus Gate</div>
              </div>
              <div className="gallery-item">
                <img src="/maxresdefault.jpg" alt="Campus Life" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">Campus Life</div>
              </div>
              <div className="gallery-item">
                <img src="/photo_2.jpg" alt="Students" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">Students</div>
              </div>
              <div className="gallery-item">
                <img src="/INU_Conference_01.png" alt="International Conference" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">International Conference</div>
              </div>
            </div>
          </section>

          <section className="info-section">
            <div className="info-card">
              <h3>First International Conference</h3>
              <p>AI, Cybersecurity, and Digital Economy. Join us on May 16, 2026.</p>
            </div>
            <div className="info-card">
              <h3>Explore Your Potential</h3>
              <p>Injibara University is committed to quality teaching, research, and community service.</p>
            </div>
          </section>
        </div>
      )}

      {page === "about" && (
        <div className="about-page-wrapper">
          <div className="about-hero">
            <h1>About Injibara University</h1>
            <p>Discover our history, our mission, and how we are integrating Artificial Intelligence to serve our community better.</p>
          </div>
          
          <div className="about-grid">
            <div className="about-card">
              <div className="about-icon">🏫</div>
              <h2>Injibara University (INU)</h2>
              <p>
                Injibara University is a public higher education institution located in Injibara, Awi Zone, Amhara Region, Ethiopia. 
                Established in 2015, the university is committed to providing quality education, fostering research, and serving the community. 
                With a beautiful green campus, modern facilities, and a dedication to exploring creative potentials, INU is shaping the future leaders of Ethiopia.
              </p>
            </div>

            <div className="about-card">
              <div className="about-icon">🤖</div>
              <h2>AI-Powered Chatbot</h2>
              <p>
                Our AI Chatbot is designed to assist students, staff, and visitors with instant answers. 
                Whether you need information about campus life, academic schedules, exams, or general inquiries, our intelligent assistant is available 24/7. 
                It also integrates with Telegram, allowing you to check your grades (Mid, Assignment, Final) and access campus services directly from your phone.
              </p>
            </div>

            <div className="about-card">
              <div className="about-icon">🎯</div>
              <h2>Our Mission</h2>
              <p>
                To produce competent, ethical, and innovative graduates through quality education, problem-solving research, and community service. 
                We strive to create a conducive learning environment that empowers students to reach their full potential.
              </p>
            </div>

            <div className="about-card">
              <div className="about-icon">👁️</div>
              <h2>Our Vision</h2>
              <p>
                To be a leading and competitive university in teaching, research, and community engagement in Ethiopia and across Africa. 
                We envision a future where technology and education work hand in hand to solve real-world problems.
              </p>
            </div>
          </div>
        </div>
      )}

      {page === "login" && (
        <div className="login-container-dark">
          <div className="login-card-dark">
            <div className="login-glow-circle">
              <img src="/injibara-logo.png.jpg" alt="INU Logo" onError={(e) => e.target.style.display = 'none'} />
              <h3 className="welcome-text">WELCOME</h3>
              <p className="sub-welcome-text">እንጅባራ ዩኒቨርሲቲ</p>
            </div>

            <form onSubmit={handleLogin} className="dark-form">
              {error && <div className="error-text-dark">{error}</div>}
              
              <div className="form-group-dark">
                <label>Student ID / Staff Code</label>
                <input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. STU001" required />
              </div>
              
              <div className="form-group-dark">
                <label>Password</label>
                <div className="password-input-wrapper">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    placeholder="••••••••" 
                    required 
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn" 
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "👁️" : "🙈"}
                  </button>
                </div>
              </div>
              
              <button type="submit" className="btn-submit-dark" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- የዳሽቦርድ ገጽ (የየራሳቸው ሚና መሰረት ያሳያል) --- */}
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
                      <form onSubmit={handleRegisterDean} className="admin-form">
                        <input type="text" placeholder="Dean Full Name" value={deanName} onChange={(e) => setDeanName(e.target.value)} required />
                        <input type="text" placeholder="Dean ID" value={deanId} onChange={(e) => setDeanId(e.target.value)} required />
                        <input type="password" placeholder="Password" value={deanPassword} onChange={(e) => setDeanPassword(e.target.value)} required />
                        <select value={deanCollege} onChange={(e) => setDeanCollege(e.target.value)}>
                          <option value="Computing">College of Computing</option>
                          <option value="Engineering">College of Engineering</option>
                          <option value="Business">College of Business</option>
                        </select>
                        <button type="submit" className="btn-admin">Register Dean</button>
                      </form>
                    </div>
                  )}

                  {adminTab === "college" && (
                    <div className="admin-card">
                      <h3>Register a College</h3>
                      <form onSubmit={handleRegisterCollege} className="admin-form">
                        <input type="text" placeholder="College Name" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} required />
                        <input type="text" placeholder="Dean Name" value={collegeDean} onChange={(e) => setCollegeDean(e.target.value)} required />
                        <button type="submit" className="btn-admin">Register College</button>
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

                  {adminTab === "manage" && (
                    <div className="admin-card">
                      <h3>Manage Users</h3>
                      <p>List of users will appear here (Coming Soon).</p>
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

                  {adminTab === "settings" && (
                    <div className="admin-card">
                      <h3>System Settings</h3>
                      <p>System configurations (Coming Soon).</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Other Roles (Dean, Head, Teacher, Student) */}
            {user.role !== "admin" && (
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