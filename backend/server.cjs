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

// 3. Dean መመዝገቢያ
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

// 4. Head መመዝገቢያ
app.post("/api/register-head", async (req, res) => {
  try {
    const { head_name, head_id, password, department } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [head_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, department, password_hash) VALUES (?, ?, 'head', ?, ?)",
      [head_id, head_name, department, password]
    );

    res.json({ message: "Head registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register head." });
  }
});

// 5. ማስታወቂያ መልቀቅ
app.post("/api/post-news", async (req, res) => {
  try {
    const { title, content, author } = req.body;
    await pool.query(
      "INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)",
      [title, content, author]
    );
    res.json({ message: "News posted successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to post news." });
  }
});

// 6. የፕሮፋይል ማስተካከያ
app.put("/api/update-profile", async (req, res) => {
  try {
    const { full_name, password, user_id } = req.body;
    if (password) {
      await pool.query(
        "UPDATE users SET full_name = ?, password_hash = ? WHERE user_id = ?",
        [full_name, password, user_id]
      );
    } else {
      await pool.query(
        "UPDATE users SET full_name = ? WHERE user_id = ?",
        [full_name, user_id]
      );
    }
    res.json({ message: "Profile updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update profile." });
  }
});

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});