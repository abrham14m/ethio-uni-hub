require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const pool = require("./db.js");
const bcrypt = require("bcryptjs");
const { answerCampusQuery } = require("./campusAssistantService.cjs");
const { startPolling } = require("./bot.cjs");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "inu_secret_2026";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post("/api/students/login", async (req, res) => {
  try {
    const { institution_student_id, password } = req.body;
    const [rows] = await pool.query("SELECT * FROM students WHERE institution_student_id = ?", [institution_student_id]);
    const student = rows[0];
    if (!student) return res.status(401).json({ error: "Invalid ID." });
    
    const valid = await bcrypt.compare(password, student.password_hash || "");
    if (!valid) return res.status(401).json({ error: "Invalid password." });

    const token = jwt.sign({ actor_type: "student", student_id: student.student_id, full_name: student.full_name }, JWT_SECRET);
    res.json({ token, student });
  } catch (err) {
    res.status(500).json({ error: "Login failed." });
  }
});

app.post("/api/staff/login", async (req, res) => {
  try {
    const { staff_code, password, role } = req.body;
    const [rows] = await pool.query("SELECT * FROM staff_users WHERE staff_code = ?", [staff_code]);
    const staff = rows[0];
    if (!staff || staff.password !== password) return res.status(401).json({ error: "Invalid credentials." });

    const token = jwt.sign({ actor_type: "staff", staff_code: staff.staff_code, role: staff.role }, JWT_SECRET);
    res.json({ token, staff });
  } catch (err) {
    res.status(500).json({ error: "Staff login failed." });
  }
});

app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message } = req.body;
    const reply = await answerCampusQuery({ pool, prompt: message });
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: "AI error." });
  }
});

app.get("/api/news", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM news ORDER BY news_id DESC");
  res.json({ news: rows });
});

app.post("/api/news", async (req, res) => {
  const { title, content, category } = req.body;
  await pool.query("INSERT INTO news (title, content, category) VALUES (?, ?, ?)", [title, content, category || "News"]);
  res.json({ message: "News added." });
});

app.get("/api/staff/authorities", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM staff_users");
  res.json(rows);
});

app.post("/api/staff/register-authority", async (req, res) => {
  const { staff_code, full_name, password, role, department } = req.body;
  await pool.query("INSERT INTO staff_users (staff_code, full_name, password, role, department) VALUES (?, ?, ?, ?, ?)", [staff_code, full_name, password, role, department]);
  res.json({ message: "Authority created." });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startPolling();
  console.log("Telegram Bot started.");
});
