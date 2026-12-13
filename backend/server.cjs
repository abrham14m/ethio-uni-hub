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

// 3. AI Chat (Advanced AI Assistant with DB Context)
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, userRole, userName } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key is missing." });
    }

    // Fetch DB context (Colleges, Departments, and News)
    let dbContext = "";
    try {
      const [colleges] = await pool.query("SELECT college_name FROM colleges");
      const [departments] = await pool.query("SELECT dept_name FROM departments");
      
      // Fetch latest news - Limit to 3 to avoid token limits
      const [news] = await pool.query("SELECT title, content, created_by_code FROM news ORDER BY created_at DESC LIMIT 3");
      
      const newsText = news.map((n, i) => `
        [News ${i + 1}]
        Title: ${n.title}
        Author: ${n.created_by_code || "Admin"}
        Content: ${n.content}
      `).join("\n");

      dbContext = `
        Current University Data:
        - Colleges: ${colleges.length > 0 ? colleges.map(c => c.college_name).join(", ") : "None"}
        - Departments: ${departments.length > 0 ? departments.map(d => d.dept_name).join(", ") : "None"}
        
        Latest University News/Announcements:
        ${news.length > 0 ? newsText : "No news posted yet."}
      `;
    } catch (dbErr) {
      console.error("Could not fetch DB context:", dbErr);
    }

    // System prompt
    const systemPrompt = `
      You are the official AI Assistant for Injibara University (INU). 
      About INU: Injibara University is a public university in Injibara, Awi Zone, Amhara Region, Ethiopia. Established in 2015.
      Currently, the user you are talking to is: ${userName || "Unknown"} (Role: ${userRole || "Guest"}).
      
      ${dbContext}
      
      Instructions:
      - Answer clearly and accurately in Amharic.
      - If the user asks about news, announcements, or recent events, read the "Latest University News/Announcements" section above carefully. 
      - Summarize the news nicely. Do NOT cut the text abruptly.
      - Keep your answers professional and helpful.
    `;

    const prompt = `${systemPrompt}\n\nUser Question: ${message}`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 2048, // Give it more room to write
        }
      }),
    });

    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error("Gemini API Error Details:", JSON.stringify(geminiData, null, 2));
      return res.status(500).json({ error: "Gemini API returned an error. Check server logs." });
    }

    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate a response right now.";
    res.json({ reply });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: "AI chat failed." });
  }
});// 4. Chat History Save
app.post("/api/student/save-chat", async (req, res) => {
  try {
    const { student_id, role, message } = req.body;
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS chat_history (
        chat_id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        role VARCHAR(10) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO chat_history (student_id, role, message) VALUES (?, ?, ?)",
      [student_id, role, message]
    );
    res.json({ message: "Chat saved successfully!" });
  } catch (err) {
    console.error("Save chat error:", err);
    res.status(500).json({ error: "Failed to save chat." });
  }
});

// 5. Fetch Chat History & 5b. Clear Chat History
app.get("/api/student/chat-history", async (req, res) => {
  try {
    const { student_id } = req.query;
    const [rows] = await pool.query(
      "SELECT role, message FROM chat_history WHERE student_id = ? ORDER BY created_at ASC",
      [student_id]
    );
    res.json({ history: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch chat history." });
  }
});

app.delete("/api/student/chat-history", async (req, res) => {
  try {
    const { student_id } = req.query;
    await pool.query("DELETE FROM chat_history WHERE student_id = ?", [student_id]);
    res.json({ message: "Chat history cleared successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to clear chat history." });
  }
});// 6. Dean መመዝገቢያ
app.post("/api/register-dean", async (req, res) => {
  try {
    const { dean_name, dean_id, password, college_name } = req.body;
    
    let [collegeRows] = await pool.query("SELECT college_id FROM colleges WHERE college_name = ?", [college_name]);
    let collegeId;
    
    if (collegeRows.length === 0) {
      const [result] = await pool.query("INSERT INTO colleges (college_name) VALUES (?)", [college_name]);
      collegeId = result.insertId;
    } else {
      collegeId = collegeRows[0].college_id;
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, college_id, password_hash) VALUES (?, ?, 'dean', ?, ?)",
      [dean_id, dean_name, collegeId, password]
    );

    res.json({ message: "Dean registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register dean." });
  }
});

// 7. የኮሌጅ መመዝገቢያ
app.post("/api/register-college", async (req, res) => {
  try {
    const { college_name } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM colleges WHERE college_name = ?", [college_name]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This college already exists." });
    }

    await pool.query(
      "INSERT INTO colleges (college_name, dean_id) VALUES (?, NULL)",
      [college_name]
    );

    res.json({ message: "College registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register college." });
  }
});

// 8. ዲፓርትመንት መመዝገቢያ
app.post("/api/register-department", async (req, res) => {
  try {
    const { dept_name, college_id } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM departments WHERE dept_name = ?", [dept_name]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This department already exists." });
    }

    await pool.query(
      "INSERT INTO departments (dept_name, college_id) VALUES (?, ?)",
      [dept_name, college_id]
    );

    res.json({ message: "Department registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register department." });
  }
});

// 9. Head መመዝገቢያ
app.post("/api/register-head", async (req, res) => {
  try {
    const { head_name, head_id, password, dept_name, college_id } = req.body;
    
    const [existingDept] = await pool.query("SELECT * FROM departments WHERE dept_name = ? AND head_id IS NOT NULL", [dept_name]);
    if (existingDept.length > 0) {
      return res.status(400).json({ error: "This department already has a Head." });
    }

    const [deptResult] = await pool.query(
      "INSERT INTO departments (dept_name, college_id, head_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE head_id = VALUES(head_id)",
      [dept_name, college_id, head_id]
    );

    let deptId = deptResult.insertId;
    if (deptResult.affectedRows === 0) {
      const [dep] = await pool.query("SELECT dept_id FROM departments WHERE dept_name = ?", [dept_name]);
      deptId = dep[0].dept_id;
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, college_id, password_hash) VALUES (?, ?, 'head', ?, ?, ?)",
      [head_id, head_name, deptId, college_id, password]
    );

    res.json({ message: "Head registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register head." });
  }
});

// 10. Teacher መመዝገቢያ
app.post("/api/register-teacher", async (req, res) => {
  try {
    const { teacher_name, teacher_id, password, dept_id } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [teacher_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, password_hash) VALUES (?, ?, 'teacher', ?, ?)",
      [teacher_id, teacher_name, dept_id, password]
    );

    res.json({ message: "Teacher registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register teacher." });
  }
});

// 11. Student መመዝገቢያ
app.post("/api/register-student", async (req, res) => {
  try {
    const { student_name, student_id, password, dept_id, batch, semester } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [student_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, batch, semester, password_hash) VALUES (?, ?, 'student', ?, ?, ?, ?)",
      [student_id, student_name, dept_id, batch, semester, password]
    );

    res.json({ message: "Student registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register student." });
  }
});

// 12. Course መመዝገቢያ
app.post("/api/register-course", async (req, res) => {
  try {
    const { course_code, course_name, credit_hours, dept_id } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM courses WHERE course_code = ?", [course_code]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This course already exists." });
    }

    await pool.query(
      "INSERT INTO courses (course_code, course_name, credit_hours, dept_id) VALUES (?, ?, ?, ?)",
      [course_code, course_name, credit_hours, dept_id]
    );

    res.json({ message: "Course registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register course." });
  }
});

// 13. የኮርሶች ዝርዝር
app.get("/api/courses-list", async (req, res) => {
  try {
    const { dept_id } = req.query;
    let query = "SELECT course_id, course_code, course_name FROM courses";
    let params = [];
    if (dept_id) {
      query += " WHERE dept_id = ?";
      params.push(dept_id);
    }
    const [rows] = await pool.query(query, params);
    res.json({ courses: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch courses." });
  }
});

// 14. Course ለ Teacher መመደብ
app.post("/api/assign-course", async (req, res) => {
  try {
    const { teacher_id, course_code, dept_id, batch } = req.body;
    
    const [existing] = await pool.query(
      "SELECT * FROM teacher_assignments WHERE course_code = ? AND batch = ?",
      [course_code, batch]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: "This course is already assigned to a teacher for this batch." });
    }

    await pool.query(
      "INSERT INTO teacher_assignments (teacher_code, course_code, dept_id, batch) VALUES (?, ?, ?, ?)",
      [teacher_id, course_code, dept_id, batch]
    );

    res.json({ message: "Course assigned successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to assign course." });
  }
});

// 15. ማስታወቂያ መልቀቅ
app.post("/api/post-news", async (req, res) => {
  try {
    const { title, content, author } = req.body;
    
    // ዳታው መኖሩን ማረጋገጥ
    if (!title || !content) {
      return res.status(400).json({ error: "Title and Content are required." });
    }

    // ዳታቤዙ መኖሩን ማረጋገጥ (ከሌለ መፍጠር)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS news (
        news_id INT AUTO_INCREMENT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_by_code VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(
      "INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)",
      [title, content, author || "Admin"]
    );
    
    res.json({ message: "News posted successfully!" });
  } catch (err) {
    console.error("❌ Post News Error:", err);
    res.status(500).json({ error: err.message || "Failed to post news." });
  }
});// 16. የፕሮፋይል ማስተካከያ
app.put("/api/update-profile", async (req, res) => {
  try {
    const { full_name, password, user_id } = req.body;
    if (password) {
      await pool.query("UPDATE users SET full_name = ?, password_hash = ? WHERE user_id = ?", [full_name, password, user_id]);
    } else {
      await pool.query("UPDATE users SET full_name = ? WHERE user_id = ?", [full_name, user_id]);
    }
    res.json({ message: "Profile updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update profile." });
  }
});

// 17. የዲን ዲፓርትመንቶች ዝርዝር
app.get("/api/dean/departments", async (req, res) => {
  try {
    const { college_id } = req.query;
    const [rows] = await pool.query("SELECT * FROM departments WHERE college_id = ?", [college_id]);
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 18. የተጠቃሚዎች ዝርዝር (Manage Users)
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT user_id, institution_id, full_name, role, batch FROM users");
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// 19. ተጠቃሚ ማጥፋት
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM users WHERE user_id = ?", [id]);
    res.json({ message: "User deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user." });
  }
});

// 20. የኮሌጆች ዝርዝር
app.get("/api/colleges", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM colleges");
    res.json({ colleges: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch colleges." });
  }
});

// 21. የዲፓርትመንት ዝርዝር
app.get("/api/departments", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM departments");
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 22. የተማሪ ውጤት ማየት
app.get("/api/student-grades", async (req, res) => {
  try {
    const { dept_id, batch } = req.query;
    let query = "SELECT u.full_name, u.institution_id, g.score, g.grade FROM grades g JOIN users u ON g.student_id = u.user_id WHERE u.dept_id = ?";
    let params = [dept_id];
    
    if (batch) {
      query += " AND u.batch = ?";
      params.push(batch);
    }
    
    const [rows] = await pool.query(query, params);
    res.json({ grades: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});

// 23. የባጅ (Batch) ዝርዝር
app.get("/api/batches", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DISTINCT batch FROM users WHERE batch IS NOT NULL");
    res.json({ batches: rows.map(r => r.batch) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch batches." });
  }
});

// 24. የተማሪዎች ዝርዝር በ Batch (ለ Teacher)
app.get("/api/teacher/students", async (req, res) => {
  try {
    const { teacher_id } = req.query;
    const [rows] = await pool.query(
      "SELECT u.user_id, u.full_name, u.institution_id, u.batch, ta.course_code FROM users u JOIN teacher_assignments ta ON ta.batch = u.batch WHERE ta.teacher_code = ? AND u.role = 'student'",
      [teacher_id]
    );
    res.json({ students: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

// ሰርቨር ማስጀመር
// Auto-fix DB table on startup
pool.query("ALTER TABLE news MODIFY title TEXT")
  .then(() => console.log("✅ Database title column updated to TEXT"))
  .catch(err => console.log("⚠️ DB Notice:", err.message));


// Auto-fix DB table on startup
pool.query("ALTER TABLE news MODIFY title TEXT")
  .then(() => console.log("✅ Database title column updated to TEXT"))
  .catch(err => console.log("⚠️ DB Notice:", err.message));



// ================= EXAM SYSTEM (TEACHER & STUDENT) =================

// 1. መምህሩ ፈተና እንዲፈጥር
app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, duration, questions } = req.body;
    
    // ሰንጠረዥ መፍጠር (ከሌለ)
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
    res.status(500).json({ error: "Failed to create exam." });
  }
});

// 2. ተማሪው ፈተናውን እንዲከፍት (በባች፣ ኮርስ እና ቁጥር)
app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code } = req.body;
    
    // የተማሪውን ባች ማግኘት
    const [users] = await pool.query("SELECT batch FROM users WHERE institution_id = ?", [student_id]);
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });
    
    const studentBatch = users[0].batch;

    const [rows] = await pool.query(
      "SELECT * FROM exams WHERE course_code = ? AND verification_code = ? AND batch = ?",
      [course_code, verification_code, studentBatch]
    );

    if (rows.length > 0) {
      // ጥያቄዎቹን ከ JSON ወደ Object መቀየር
      const examData = rows[0];
      examData.questions = JSON.parse(examData.questions);
      res.json({ success: true, exam: examData });
    } else {
      res.status(401).json({ success: false, error: "Invalid verification code, course, or batch mismatch." });
    }
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam." });
  }
});

// 3. ተማሪው መልሱን አስገብቶ እንዲያልቅ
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

// ===================================================================app.listen(PORT, () => {
  console.log('Server running on port ' + PORT);
});