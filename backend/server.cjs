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

    const token = jwt.sign({ id: user.user_id, role: user.role, college_id: user.college_id, dept_id: user.dept_id }, JWT_SECRET);
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: "Login failed." });
  }
});

// 3. AI Chat
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, userRole, userName } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is missing." });
    }

    let dbContext = "";
    try {
      const [news] = await pool.query("SELECT title, content, created_by_code FROM news ORDER BY created_at DESC LIMIT 3");
      const newsText = news.map((n, i) => `[News ${i + 1}]\nTitle: ${n.title}\nAuthor: ${n.created_by_code || "Admin"}\nContent: ${n.content}`).join("\n");
      dbContext = `Latest News:\n${news.length > 0 ? newsText : "No news posted yet."}`;
    } catch (dbErr) {
      console.error("Could not fetch DB context:", dbErr);
    }

    const systemPrompt = `You are the official AI Assistant for Injibara University (INU). Current user: ${userName || "Unknown"} (Role: ${userRole || "Guest"}).\n${dbContext}\nAnswer clearly in Amharic. Summarize news nicely without cutting the text.`;
    const prompt = `${systemPrompt}\n\nUser Question: ${message}`;
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 2048 },
      }),
    });

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      console.error("Gemini Error:", JSON.stringify(geminiData));
      return res.status(500).json({ error: "Gemini API returned an error." });
    }

    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate a response.";
    res.json({ reply });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: "AI chat failed." });
  }
});

// 4. Chat History Save
app.post("/api/student/save-chat", async (req, res) => {
  try {
    const { student_id, role, message } = req.body;
    await pool.query("INSERT INTO chat_history (student_id, role, message) VALUES (?, ?, ?)", [student_id, role, message]);
    res.json({ message: "Chat saved successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to save chat." });
  }
});

// 5. Fetch Chat History & Clear
app.get("/api/student/chat-history", async (req, res) => {
  try {
    const { student_id } = req.query;
    const [rows] = await pool.query("SELECT role, message FROM chat_history WHERE student_id = ? ORDER BY created_at ASC", [student_id]);
    res.json({ history: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch chat history." });
  }
});

app.delete("/api/student/chat-history", async (req, res) => {
  try {
    const { student_id } = req.query;
    await pool.query("DELETE FROM chat_history WHERE student_id = ?", [student_id]);
    res.json({ message: "Chat history cleared!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to clear chat." });
  }
});

// 6. ማስታወቂያ መልቀቅ
app.post("/api/post-news", async (req, res) => {
  try {
    const { title, content, author } = req.body;
    if (!title || !content) return res.status(400).json({ error: "Title and Content are required." });
    await pool.query("INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)", [title, content, author || "Admin"]);
    res.json({ message: "News posted successfully!" });
  } catch (err) {
    console.error("Post news error:", err);
    res.status(500).json({ error: err.message || "Failed to post news." });
  }
});

// 7. የዜና ማውጫ
app.get("/api/news", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM news ORDER BY created_at DESC");
    res.json({ news: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch news." });
  }
});

// 8. HEAD - መምህር መመዝገቢያ
app.post("/api/register-teacher", async (req, res) => {
  try {
    const { teacher_name, teacher_id, password, dept_id } = req.body;
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [teacher_id]);
    if (existing.length > 0) return res.status(400).json({ error: "This ID is already registered." });

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, password_hash) VALUES (?, ?, 'teacher', ?, ?)",
      [teacher_id, teacher_name, dept_id, password]
    );
    res.json({ message: "Teacher registered successfully!" });
  } catch (err) {
    console.error("Register teacher error:", err);
    res.status(500).json({ error: "Failed to register teacher." });
  }
});

// 9. HEAD - ተማሪ መመዝገቢያ (Semester እና Year ጨምሮ)
app.post("/api/register-student", async (req, res) => {
  try {
    const { student_name, student_id, password, dept_id, batch, semester, year } = req.body;
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [student_id]);
    if (existing.length > 0) return res.status(400).json({ error: "This ID is already registered." });

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, batch, semester, year, password_hash) VALUES (?, ?, 'student', ?, ?, ?, ?, ?)",
      [student_id, student_name, dept_id, batch, semester, year, password]
    );
    res.json({ message: "Student registered successfully!" });
  } catch (err) {
    console.error("Register student error:", err);
    res.status(500).json({ error: "Failed to register student." });
  }
});

// 10. HEAD - ኮርስ መመዝገቢያ
app.post("/api/register-course", async (req, res) => {
  try {
    const { course_code, course_name, credit_hours, dept_id } = req.body;
    const [existing] = await pool.query("SELECT * FROM courses WHERE course_code = ?", [course_code]);
    if (existing.length > 0) return res.status(400).json({ error: "This course already exists." });

    await pool.query(
      "INSERT INTO courses (course_code, course_name, credit_hours, dept_id) VALUES (?, ?, ?, ?)",
      [course_code, course_name, credit_hours, dept_id]
    );
    res.json({ message: "Course registered successfully!" });
  } catch (err) {
    console.error("Register course error:", err);
    res.status(500).json({ error: "Failed to register course." });
  }
});

// 11. HEAD - ኮርስ ለመምህር መመደብ
app.post("/api/assign-course", async (req, res) => {
  try {
    const { teacher_id, course_code, dept_id, batch } = req.body;
    const [existing] = await pool.query(
      "SELECT * FROM teacher_assignments WHERE course_code = ? AND batch = ?",
      [course_code, batch]
    );
    if (existing.length > 0) return res.status(400).json({ error: "This course is already assigned for this batch." });

    await pool.query(
      "INSERT INTO teacher_assignments (teacher_code, course_code, dept_id, batch) VALUES (?, ?, ?, ?)",
      [teacher_id, course_code, dept_id, batch]
    );
    res.json({ message: "Course assigned successfully!" });
  } catch (err) {
    console.error("Assign course error:", err);
    res.status(500).json({ error: "Failed to assign course." });
  }
});

// ================= EXAM SYSTEM =================

// 12. መምህሩ ፈተና እንዲፈጥር (Semester ጨምሮ)
app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, semester, duration, questions } = req.body;
    
    if (!course_code || !verification_code || !questions || questions.length === 0) {
      return res.status(400).json({ error: "Missing required fields or questions." });
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, semester, duration, questions) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, semester, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

// 13. ተማሪው ፈተናውን እንዲከፍት (Batch እና Semester አጣርቶ)
app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code } = req.body;
    
    const [users] = await pool.query("SELECT batch, semester FROM users WHERE institution_id = ?", [student_id]);
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });
    
    const studentBatch = users[0].batch;
    const studentSemester = users[0].semester || 'Semester 1'; // ካልተመዘገበ ነባሪ ዋጋ መስጠት

    // የፈተናውን ሲፈልግ Semester ካለው አጣርቶ፣ ከሌለው ባች ብቻ አጣርቶ እንዲያገኝ
    const [rows] = await pool.query(
      `SELECT * FROM exams 
       WHERE course_code = ? AND verification_code = ? AND batch = ? 
       AND (semester = ? OR semester IS NULL OR semester = '')`,
      [course_code, verification_code, studentBatch, studentSemester]
    );

    if (rows.length > 0) {
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid code, batch, or semester mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});
    
    const studentBatch = users[0].batch;
    const studentSemester = users[0].semester;

    const [rows] = await pool.query(
      "SELECT * FROM exams WHERE course_code = ? AND verification_code = ? AND batch = ? AND semester = ?",
      [course_code, verification_code, studentBatch, studentSemester]
    );

    if (rows.length > 0) {
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid code, batch, or semester mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});

// 14. ተማሪው መልሱን አስገብቶ እንዲያልቅ
app.post("/api/student/submit-exam", async (req, res) => {
  try {
    const { student_id, exam_id, answers } = req.body;
    
    await pool.query(
      "INSERT INTO exam_results (student_id, exam_id, answers) VALUES (?, ?, ?)",
      [student_id, exam_id, JSON.stringify(answers)]
    );
    res.json({ message: "Exam submitted successfully!" });
  } catch (err) {
    console.error("Submit exam error:", err);
    res.status(500).json({ error: "Failed to submit exam." });
  }
});

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});