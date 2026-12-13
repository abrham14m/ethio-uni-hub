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

// 8. የፈተና ስርዓት (Exam System)
app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, duration, questions } = req.body;
    
    if (!course_code || !verification_code || !questions || questions.length === 0) {
      return res.status(400).json({ error: "Missing required fields or questions." });
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS exams (
        exam_id INT AUTO_INCREMENT PRIMARY KEY,
        course_code VARCHAR(50) NOT NULL,
        verification_code VARCHAR(20) NOT NULL,
        teacher_id VARCHAR(50) NOT NULL,
        batch VARCHAR(50) NOT NULL,
        duration INT NOT NULL,
        questions JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS exams (
        exam_id INT AUTO_INCREMENT PRIMARY KEY,
        course_code VARCHAR(50) NOT NULL,
        verification_code VARCHAR(20) NOT NULL,
        teacher_id VARCHAR(50) NOT NULL,
        batch VARCHAR(50) NOT NULL,
        duration INT NOT NULL,
        questions JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    // ሰንጠረዡ መኖሩን ማረጋገጥ
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exams (
        exam_id INT AUTO_INCREMENT PRIMARY KEY,
        course_code VARCHAR(50) NOT NULL,
        verification_code VARCHAR(20) NOT NULL,
        teacher_id VARCHAR(50) NOT NULL,
        batch VARCHAR(50) NOT NULL,
        duration INT NOT NULL,
        questions JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    // ሰንጠረዡን መፍጠር
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exams (
        exam_id INT AUTO_INCREMENT PRIMARY KEY,
        course_code VARCHAR(50) NOT NULL,
        verification_code VARCHAR(20) NOT NULL,
        teacher_id VARCHAR(50) NOT NULL,
        batch VARCHAR(50) NOT NULL,
        duration INT NOT NULL,
        questions JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, duration, JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Failed to create exam." });
  }
});

app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code } = req.body;
    
    const [users] = await pool.query("SELECT batch FROM users WHERE institution_id = ?", [student_id]);
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });
    
    const studentBatch = users[0].batch;

    const [rows] = await pool.query(
      "SELECT * FROM exams WHERE course_code = ? AND verification_code = ? AND batch = ?",
      [course_code, verification_code, studentBatch]
    );

    if (rows.length > 0) {
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid code or batch mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});

app.post("/api/student/submit-exam", async (req, res) => {
  try {
    const { student_id, exam_id, answers } = req.body;
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exam_results (
        result_id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) NOT NULL,
        exam_id INT NOT NULL,
        answers JSON NOT NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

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

// ================= EXAM SYSTEM =================

app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, duration, questions } = req.body;
    
    if (!course_code || !verification_code || !questions || questions.length === 0) {
      return res.status(400).json({ error: "Missing required fields or questions." });
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code } = req.body;
    
    const [users] = await pool.query("SELECT batch FROM users WHERE institution_id = ?", [student_id]);
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });
    
    const studentBatch = users[0].batch;

    const [rows] = await pool.query(
      "SELECT * FROM exams WHERE course_code = ? AND verification_code = ? AND batch = ?",
      [course_code, verification_code, studentBatch]
    );

    if (rows.length > 0) {
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid code or batch mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});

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

// ===============================================

// ሰርቨር ማስጀመር

// ================= EXAM SYSTEM =================

app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, duration, questions } = req.body;
    
    if (!course_code || !verification_code || !questions || questions.length === 0) {
      return res.status(400).json({ error: "Missing required fields or questions." });
    }

    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, duration, questions) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_code, teacher_id, batch, Number(duration), JSON.stringify(questions)]
    );
    
    res.json({ message: "Exam created successfully!" });
  } catch (err) {
    console.error("Create exam error:", err);
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code } = req.body;
    
    const [users] = await pool.query("SELECT batch FROM users WHERE institution_id = ?", [student_id]);
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });
    
    const studentBatch = users[0].batch;

    const [rows] = await pool.query(
      "SELECT * FROM exams WHERE course_code = ? AND verification_code = ? AND batch = ?",
      [course_code, verification_code, studentBatch]
    );

    if (rows.length > 0) {
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid code or batch mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});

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

// ===============================================

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});