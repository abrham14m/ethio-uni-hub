require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "inu_secret_2026";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// ዳታቤዝ ግንኙነት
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

// 1. የጤና ማረጋገጫ
app.get("/api/health", (req, res) => res.json({ ok: true }));

// 2. የመግቢያ አድራሻ (Login)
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

// 3. Dean መመዝገቢያ (Register Dean) - ከ app.listen በፊት መሆን አለበት
app.post("/api/register-dean", async (req, res) => {
  try {
    const { dean_name, dean_id, password, college } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [dean_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, department, password_hash) VALUES (?, ?, 'dean', ?, ?)",
      [dean_id, dean_name, college, password]
    );

    res.json({ message: "Dean registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register dean." });
  }
});

// 4. የ AI Chat አድራሻ
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message } = req.body;
    const reply = `ሰላም! እኔ የINU AI አስተማሪ ነኝ። ጥያቄህ፦ "${message}" ተቀብያለሁ። (ይህ የሙከራ መልስ ነው።)`;
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: "AI error." });
  }
});

// 5. የዜናዎች (News) አድራሻ
app.get("/api/news", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM news ORDER BY news_id DESC");
    res.json({ news: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch news." });
  }
});

// 6. የሁሉንም ሚናዎች መመዝገቢያ (ለሙከራ)
app.post("/api/register", async (req, res) => {
  try {
    const { institution_id, full_name, role, department, password } = req.body;
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [institution_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "ID already exists." });
    }
    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, department, password_hash) VALUES (?, ?, ?, ?, ?)",
      [institution_id, full_name, role, department, password]
    );
    res.json({ message: "User registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Registration failed." });
  }
});

// --- ሰርቨር ማስጀመር (app.listen ሁልጊዜ መጨረሻ ላይ መሆን አለበት) ---
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log("Backend deployed successfully.");
});