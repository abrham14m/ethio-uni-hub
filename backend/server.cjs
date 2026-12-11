require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "inu_secret_2026";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// ???? ?????
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

// ??? ?????
app.get("/api/health", (req, res) => res.json({ ok: true }));

// 1. ????? (Login) API - ???? ???? ???????
app.post("/api/login", async (req, res) => {
  try {
    const { institution_id, password } = req.body;
    if (!institution_id || !password) return res.status(400).json({ error: "ID and password required." });

    const [rows] = await pool.query("SELECT * FROM users WHERE institution_id = ? LIMIT 1", [institution_id]);
    const user = rows[0];
    if (!user) return res.status(401).json({ error: "Invalid credentials." });

    // ????? ????? (???? ??? ?? ??????? ???? ????????)
    // ??? ?? ?? bcrypt.compare ???? ????
    const validPassword = password === user.password_hash;
    if (!validPassword) return res.status(401).json({ error: "Invalid credentials." });

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role, full_name: user.full_name },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        institution_id: user.institution_id,
        full_name: user.full_name,
        role: user.role,
        department: user.department,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed." });
  }
});

// 2. ? AI Chat API
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message } = req.body;
    const reply = `???! ?? ?INU AI ????? ??? ????? "${message}" ??????? (?? ???? ??? ???)`;
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: "AI error." });
  }
});

// 3. ????? (News) API
app.get("/api/news", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM news ORDER BY news_id DESC");
    res.json({ news: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch news." });
  }
});

// ???? ?????
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log("Backend deployed successfully.");
});

// Dean ?????? (Register Dean)
app.post("/api/register-dean", async (req, res) => {
  try {
    const { dean_name, dean_id, password, college } = req.body;
    
    // 1. ?? ???? ?????
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [dean_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    // 2. ??? ?? ???? (role = 'dean')
    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, department, password_hash) VALUES (?, ?, 'dean', ?, ?)",
      [dean_id, dean_name, college, password]
    );

    res.json({ message: "Dean registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register dean." });
  }
});

// ????? ???? (Login) - ???? ???? ???????
app.post("/api/login", async (req, res) => {
  try {
    const { institution_id, password } = req.body;
    const [rows] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [institution_id]);
    const user = rows[0];
    
    if (!user || user.password_hash !== password) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const token = jwt.sign({ id: user.user_id, role: user.role }, JWT_SECRET);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: "Login failed." });
  }
});
