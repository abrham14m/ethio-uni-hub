import React, { useState } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState("home");
  const [loginType, setLoginType] = useState("student");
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
      const endpoint = loginType === "student" ? "/students/login" : "/staff/login";
      const payload = loginType === "student" ? { institution_student_id: id, password } : { staff_code: id, password };
      const data = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(payload) });
      if (data.token) {
        localStorage.setItem("ethio_uni_token", data.token);
        setUser(data.student || data.staff);
        setPage("dashboard");
      }
    } catch (err) {
      setError(err.message || "Login failed");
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
    <div style={{ minHeight: "100vh", background: "#051324", color: "#fff", fontFamily: "sans-serif" }}>
      <nav style={{ padding: "16px 24px", background: "#0b1f3a", display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid #1e3a5f" }}>
        <span style={{ fontWeight: 800, color: "#facc15", fontSize: "18px" }}>INU Hub</span>
        <button onClick={() => setPage("home")} style={{ background: "transparent", color: "#fff", border: "1px solid #334155", padding: "8px 14px", borderRadius: "8px", cursor: "pointer" }}>Home</button>
        <button onClick={() => setPage("about")} style={{ background: "transparent", color: "#fff", border: "1px solid #334155", padding: "8px 14px", borderRadius: "8px", cursor: "pointer" }}>About</button>
        {!user ? (
          <button onClick={() => setPage("login")} style={{ background: "#0284c7", color: "#fff", border: "none", padding: "8px 14px", borderRadius: "8px", cursor: "pointer" }}>Login</button>
        ) : (
          <>
            <button onClick={() => setPage("dashboard")} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "8px 14px", borderRadius: "8px", cursor: "pointer" }}>Dashboard</button>
            <button onClick={handleLogout} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "8px 14px", borderRadius: "8px", cursor: "pointer" }}>Logout</button>
          </>
        )}
      </nav>

      {page === "home" && (
        <main style={{ padding: "40px 24px", maxWidth: "900px", margin: "0 auto" }}>
          <h1 style={{ color: "#facc15" }}>Welcome to Injibara University</h1>
          <p style={{ lineHeight: 1.8, color: "#cbd5e1" }}>Ethio Uni Hub is your gateway to academic services, AI assistance, and course management.</p>
        </main>
      )}

      {page === "about" && (
        <main style={{ padding: "40px 24px", maxWidth: "900px", margin: "0 auto" }}>
          <h1 style={{ color: "#38bdf8" }}>About INU</h1>
          <p style={{ lineHeight: 1.8, color: "#cbd5e1" }}>Injibara University is a public higher education institution in Injibara, Awi Zone, Amhara Region, Ethiopia, dedicated to quality teaching, research, and digital student services.</p>
        </main>
      )}

      {page === "login" && (
        <main style={{ padding: "40px 24px", maxWidth: "420px", margin: "0 auto" }}>
          <div style={{ background: "#0b1f3a", border: "1px solid #1e3a5f", borderRadius: "16px", padding: "24px" }}>
            <h2 style={{ color: "#facc15", marginTop: 0 }}>Login</h2>
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <select value={loginType} onChange={(e) => setLoginType(e.target.value)} style={{ padding: "10px", borderRadius: "8px", background: "#061426", color: "#fff", border: "1px solid #1e3a5f" }}>
                <option value="student">Student Login</option>
                <option value="staff">Staff / Teacher Login</option>
              </select>
              <input type="text" placeholder={loginType === "student" ? "Student ID" : "Staff Code"} value={id} onChange={(e) => setId(e.target.value)} required style={{ padding: "10px", borderRadius: "8px", background: "#061426", color: "#fff", border: "1px solid #1e3a5f" }} />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: "10px", borderRadius: "8px", background: "#061426", color: "#fff", border: "1px solid #1e3a5f" }} />
              {error && <p style={{ color: "#fca5a5", margin: 0, fontSize: "14px" }}>{error}</p>}
              <button type="submit" disabled={loading} style={{ padding: "12px", background: "#0284c7", color: "#fff", border: "none", borderRadius: "8px", fontWeight: 700, cursor: "pointer" }}>
                {loading ? "Loading..." : "Enter"}
              </button>
            </form>
          </div>
        </main>
      )}

      {page === "dashboard" && user && (
        <main style={{ padding: "40px 24px", maxWidth: "900px", margin: "0 auto" }}>
          <div style={{ background: "#0b1f3a", border: "1px solid #1e3a5f", borderRadius: "16px", padding: "24px" }}>
            <h2 style={{ color: "#facc15", marginTop: 0 }}>Dashboard</h2>
            <p>Welcome, <strong>{user.full_name || user.staff_code}</strong></p>
            <p style={{ color: "#94a3b8", fontSize: "14px" }}>Role: {user.role || "student"}</p>
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
