require("dotenv").config();
const express = require("express");
const multer = require("multer");
const upload = multer({ dest: "uploads/" });
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "inu_secret_2026";

app.use(cors({ origin: "https://ethio-uni-hub-m5j1.onrender.com", credentials: true }));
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


// 3. Dean መመዝገቢያ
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

// 4. የኮሌጅ መመዝገቢያ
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

// 5. ዲፓርትመንት መመዝገቢያ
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

// 6. Head መመዝገቢያ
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

// 7. Teacher መመዝገቢያ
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

// 8. Student መመዝገቢያ
app.post("/api/register-student", async (req, res) => {
  try {
    const { student_name, student_id, password, dept_id, batch, semester } = req.body;
    
    if (!batch) {
      return res.status(400).json({ error: "Batch is required." });
    }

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

// 9. Course መመዝገቢያ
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

// 10. Course ለ Teacher መመደብ (Batch እና Semester ያለው)


// 11. የተማሪዎች ዝርዝር በ Batch (ለ Teacher)
app.get("/api/teacher/students", async (req, res) => {
  try {
    const { teacher_id } = req.query;
    const [rows] = await pool.query(
      "SELECT DISTINCT u.user_id, u.full_name, u.institution_id, u.batch, u.semester, ta.course_code FROM users u JOIN teacher_assignments ta ON ta.batch = u.batch AND ta.semester = u.semester WHERE ta.teacher_code = ? AND u.role = 'student'",
      [teacher_id]
    );
    res.json({ students: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

// 12. የባጅ (Batch) ዝርዝር
app.get("/api/batches", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DISTINCT batch FROM users WHERE batch IS NOT NULL");
    res.json({ batches: rows.map(r => r.batch) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch batches." });
  }
});

// 13. ማስታወቂያ መልቀቅ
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

// 14. የፕሮፋይል ማስተካከያ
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

// 15. የዲን ዲፓርትመንቶች ዝርዝር
app.get("/api/dean/departments", async (req, res) => {
  try {
    const { college_id } = req.query;
    const [rows] = await pool.query("SELECT * FROM departments WHERE college_id = ?", [college_id]);
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 16. የተጠቃሚዎች ዝርዝር (Manage Users)
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT user_id, institution_id, full_name, role, batch FROM users");
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// 17. ተጠቃሚ ማጥፋት
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM users WHERE user_id = ?", [id]);
    res.json({ message: "User deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user." });
  }
});

// 18. የኮሌጆች ዝርዝር
app.get("/api/colleges", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM colleges");
    res.json({ colleges: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch colleges." });
  }
});

// 19. የዲፓርትመንት ዝርዝር
app.get("/api/departments", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM departments");
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 20. የተማሪ ውጤት ማየት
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

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
// የኮርሶች ዝርዝር (ለ Dropdown)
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



// Admin መመዝገቢያ (ለመጀመሪያ ጊዜ ብቻ)
app.post("/api/register-admin", async (req, res) => {
  try {
    const { admin_name, admin_id, password } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE role = 'admin'");
    if (existing.length > 0) {
      return res.status(400).json({ error: "Admin already exists." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, password_hash) VALUES (?, ?, 'admin', ?)",
      [admin_id, admin_name, password]
    );

    res.json({ message: "Admin registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register admin." });
  }
});

// መምህራን ዝርዝር (ለ Dropdown)
app.get("/api/teachers-list", async (req, res) => {
  try {
    const { dept_id } = req.query;
    let query = "SELECT user_id, institution_id, full_name FROM users WHERE role = 'teacher'";
    let params = [];
    if (dept_id) {
      query += " AND dept_id = ?";
      params.push(dept_id);
    }
    const [rows] = await pool.query(query, params);
    res.json({ teachers: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch teachers." });
  }
});

// መምህራን ዝርዝር (ለ Dropdown)
app.get("/api/teachers-list", async (req, res) => {
  try {
    const { dept_id } = req.query;
    let query = "SELECT user_id, institution_id, full_name FROM users WHERE role = 'teacher'";
    let params = [];
    if (dept_id) {
      query += " AND dept_id = ?";
      params.push(dept_id);
    }
    const [rows] = await pool.query(query, params);
    res.json({ teachers: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch teachers." });
  }
});



// Course ለ Teacher መመደብ (Batch እና Semester ያለው)



// ==========================================
// Course ለ Teacher መመደብ (Batch እና Semester ያለው)
// ==========================================



// ==========================================
// Course ለ Teacher መመደብ (Batch እና Semester ያለው)
// ==========================================
app.post("/api/assign-course", async (req, res) => {
  try {
    const { teacher_id, course_code, dept_id, batch, semester } = req.body;
    
    console.log("Received assign-course data:", req.body);

    if (!batch || !semester) {
      return res.status(400).json({ error: "Batch and Semester are required." });
    }

    // ኮርሱ ቀድሞ መመደቡን አረጋግጥ
    const [existing] = await pool.query(
      "SELECT * FROM teacher_assignments WHERE course_code = ? AND batch = ? AND semester = ?",
      [course_code, batch, semester]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ error: "This course is already assigned for this batch and semester." });
    }

    // አዲስ መደብ አስገባ
    await pool.query(
      "INSERT INTO teacher_assignments (teacher_code, course_code, dept_id, batch, semester) VALUES (?, ?, ?, ?, ?)",
      [teacher_id, course_code, dept_id, batch, semester]
    );

    res.json({ message: "Course assigned successfully!" });
  } catch (err) {
    console.error("Assign Course Error:", err);
    res.status(500).json({ error: "Failed to assign course." });
  }
});


// ==========================================
// የመግቢያ አድራሻ (Login)
// ==========================================



// ==========================================
// የመግቢያ አድራሻ (Login) - ለሁሉም ሚናዎች
// ==========================================
app.post("/api/login", async (req, res) => {
  try {
    const { institution_id, password } = req.body;
    console.log("Login attempt for:", institution_id);

    const [rows] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [institution_id]);
    const user = rows[0];
    
    if (!user) {
      console.log("User not found:", institution_id);
      return res.status(401).json({ error: "User not found." });
    }

    // የይለፍ ቃል ማወዳደር (Plain text - ኮዱ እንዳለው)
    if (user.password_hash !== password) {
      console.log("Password mismatch for:", institution_id);
      return res.status(401).json({ error: "Invalid credentials." });
    }

    // ቶከን መፍጠር
    const token = jwt.sign(
      { id: user.user_id, role: user.role, college_id: user.college_id, dept_id: user.dept_id }, 
      JWT_SECRET
    );
    
    console.log("Login successful:", user.full_name, "Role:", user.role);
    
    // ለፊት ገጹ የሚላክ መረጃ
    res.json({ 
      token, 
      user: {
        user_id: user.user_id,
        institution_id: user.institution_id,
        full_name: user.full_name,
        role: user.role,
        college_id: user.college_id,
        dept_id: user.dept_id,
        batch: user.batch,
        semester: user.semester
      } 
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: "Login failed." });
  }
});


// ==========================================
// 📝 የፈተና እና የፋይል አስተዳደር Routes
// ==========================================

// 3. የውጤት ማስገቢያ (Teacher)
app.post("/api/save-grades", async (req, res) => {
  try {
    const { student_id, course_code, mid_score, assignment_score, final_score, semester } = req.body;
    
    const [existing] = await pool.query(
      "SELECT * FROM grades WHERE student_id = ? AND course_code = ? AND semester = ?",
      [student_id, course_code, semester]
    );

    if (existing.length > 0) {
      await pool.query(
        "UPDATE grades SET mid_score = ?, assignment_score = ?, final_score = ? WHERE grade_id = ?",
        [mid_score, assignment_score, final_score, existing[0].grade_id]
      );
    } else {
      await pool.query(
        "INSERT INTO grades (student_id, course_code, mid_score, assignment_score, final_score, semester) VALUES (?, ?, ?, ?, ?, ?)",
        [student_id, course_code, mid_score, assignment_score, final_score, semester]
      );
    }

    res.json({ message: "Grades saved successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save grades." });
  }
});

// 4. ፋይል መጫን (Upload)



app.post("/api/upload-file", upload.single('file'), async (req, res) => {
  try {
    const { course_code, batch, uploaded_by } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    await pool.query(
      "INSERT INTO files (file_name, file_path, file_type, course_code, batch, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)",
      [file.originalname, file.path, file.mimetype, course_code, batch, uploaded_by]
    );

    res.json({ message: "File uploaded successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to upload file." });
  }
});









// ==========================================
// 📝 የፈተና እና የውጤት አስተዳደር
// ==========================================


// ==========================================
// 📝 የፈተና እና የውጤት አስተዳደር
// ==========================================

// 1. አዲስ ፈተና መፍጠር (ጥያቄዎችን ጨምሮ)
app.post("/api/create-exam", async (req, res) => {
  try {
    const { course_code, verification_number, duration_minutes, batch, semester, questions, created_by } = req.body;
    
    const [examResult] = await pool.query(
      "INSERT INTO exams (course_code, verification_number, duration_minutes, batch, semester, created_by) VALUES (?, ?, ?, ?, ?, ?)",
      [course_code, verification_number, duration_minutes, batch, semester, created_by]
    );
    const examId = examResult.insertId;

    for (const q of questions) {
      await pool.query(
        "INSERT INTO questions (exam_id, question_text, question_type, option_a, option_b, option_c, option_d, correct_answer) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [examId, q.question_text, q.question_type, q.option_a || null, q.option_b || null, q.option_c || null, q.option_d || null, q.correct_answer]
      );
    }

    res.json({ message: "Exam created successfully!", exam_id: examId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create exam." });
  }
});

// 2. የተፈተኑ ተማሪዎች ውጤት ማምጣት
app.get("/api/exam-results/:examId", async (req, res) => {
  try {
    const { examId } = req.params;
    const [rows] = await pool.query(
      "SELECT er.*, u.full_name, u.institution_id FROM exam_results er JOIN users u ON er.student_id = u.user_id WHERE er.exam_id = ?",
      [examId]
    );
    res.json({ results: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch results." });
  }
});


// ==========================================
// 🎓 የተማሪ ሚና Routes
// ==========================================

// 1. የተማሪ ውጤት ማምጣት
app.get("/api/student/my-grades/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const [rows] = await pool.query(
      "SELECT g.*, c.course_name FROM grades g LEFT JOIN courses c ON g.course_code = c.course_code WHERE g.student_id = ?",
      [studentId]
    );
    res.json({ grades: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});

// 2. ፈተና በ Verification Number ማምጣት
app.get("/api/student/exam/:verificationNumber", async (req, res) => {
  try {
    const { verificationNumber } = req.params;
    const [exams] = await pool.query(
      "SELECT * FROM exams WHERE verification_number = ?",
      [verificationNumber]
    );
    if (exams.length === 0) {
      return res.status(404).json({ error: "Exam not found." });
    }
    const exam = exams[0];
    const [questions] = await pool.query(
      "SELECT * FROM questions WHERE exam_id = ?",
      [exam.exam_id]
    );
    res.json({ exam, questions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch exam." });
  }
});

// 3. የፈተና ውጤት ማስገባት
app.post("/api/student/submit-exam", async (req, res) => {
  try {
    const { exam_id, student_id, score } = req.body;
    await pool.query(
      "INSERT INTO exam_results (exam_id, student_id, score) VALUES (?, ?, ?)",
      [exam_id, student_id, score]
    );
    res.json({ message: "Exam submitted successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit exam." });
  }
});

// 4. የተማሪ ፋይሎችን ማምጣት (በ batch እና course)
app.get("/api/student/files", async (req, res) => {
  try {
    const { batch, course_code } = req.query;
    let query = "SELECT * FROM files WHERE 1=1";
    let params = [];
    if (batch) { query += " AND batch = ?"; params.push(batch); }
    if (course_code) { query += " AND course_code = ?"; params.push(course_code); }
    const [rows] = await pool.query(query, params);
    res.json({ files: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch files." });
  }
});

// 5. የ AI ረዳት (Chat)



// AI Chat endpoint for students (Gemini API)



// AI Chat endpoint for students (Gemini API)



// AI Chat endpoint for students (Gemini API)



// AI Chat endpoint for students (Gemini API)



// AI Chat endpoint for students (Gemini API)




// AI Chat endpoint for students (Gemini API)



// AI Chat endpoint for students (Gemini API with retry logic)



// AI Chat endpoint for students (Gemini API with INU Context)



// AI Chat endpoint for students (Gemini API with INU Context)



// AI Chat endpoint with URL Context (INU official links)



// AI Chat endpoint with URL Context (INU official links)



// AI Chat endpoint with URL Context (INU official links)



// AI Chat endpoint (No URL Context - Direct Info)



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with URL Context (INU official links)



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with Google Search Grounding



// AI Chat endpoint with Google Search Grounding




// AI Chat endpoint with History, Language Detection, and Retry Logic



// AI Chat endpoint with comprehensive INU knowledge base



// AI Chat endpoint with comprehensive INU knowledge base



// AI Chat endpoint with comprehensive INU knowledge base




// ==========================================
// 💬 Chat History API
// ==========================================

// የውይይት ታሪክ ማስቀመጥ
app.post("/api/student/save-chat", async (req, res) => {
  try {
    const { student_id, role, message } = req.body;
    await pool.query(
      "INSERT INTO chat_history (student_id, role, message) VALUES (?, ?, ?)",
      [student_id, role, message]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save chat." });
  }
});

// የውይይት ታሪክ ማምጣት
app.get("/api/student/chat-history/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const [rows] = await pool.query(
      "SELECT role, message FROM chat_history WHERE student_id = ? ORDER BY created_at ASC",
      [studentId]
    );
    res.json({ history: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch chat history." });
  }
});

// ==========================================
// 🤖 AI Chat (with INU Knowledge Base)
// ==========================================
app.post("/api/student/ask-ai", async (req, res) => {
  try {
    const { question, history } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({ reply: "AI ረዳት አገልግሎት ገና አልተዋቀረም።" });
    }
    
    let chatHistory = [];
    if (history && Array.isArray(history)) {
      chatHistory = history.map(msg => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.message || msg.text }]
      }));
    }

    const inuKnowledge = "You are the official AI assistant for Injibara University (INU). " +
      "Here is the complete knowledge base about INU campus, buildings, and services: " +
      "=== CAMPUS ENTRANCE GATES === " +
      "The campus has 4 main gates. " +
      "Normal students can enter/exit the campus from 12:00 AM (noon) to 12:00 AM (midnight). " +
      "=== DORMITORIES === " +
      "There are 8 male dormitories and 5 female dormitories. " +
      "Dormitory buildings include: Building 201, 203, 205, 208, 2010. " +
      "=== CAFETERIAS === " +
      "There are 2 main student cafeterias. " +
      "Cafeteria 1: Located between Building 201, 203, and 2010 (male dormitories). " +
      "Cafeteria 2: Located in front of the new auditorium under construction, between classrooms and the clinic. " +
      "Small breakfast snack bars are also available. " +
      "There are 2 cafes: One is located in front of the main square (Wana Awudabay), facing north. " +
      "Cafeteria service hours: Breakfast 1:00 - 2:30 (local time), Lunch 5:30 - 7:30, Dinner 10:30 - 12:30. " +
      "=== STUDENT CLINIC === " +
      "Located south of the library. " +
      "1st floor has a shop, male and female barber shops. " +
      "Clinic service hours: 2:00 - 6:00 (local time) and 8:00 - 11:00. " +
      "Emergency service: 24 hours open. " +
      "=== LIBRARY === " +
      "Library has a reading and computer section inside. " +
      "Open from 2:00 AM (local time) to 10:00 PM (local time). " +
      "Located north of the clinic. " +
      "=== CLASSROOMS === " +
      "There are 4 main classroom buildings. " +
      "All are located behind the administration building (east/north direction). " +
      "The main administration building is east of the working auditorium. " +
      "4th floor has a meeting hall. " +
      "=== ADMINISTRATION BUILDING === " +
      "Main administration building is located next to the working auditorium on the east side. " +
      "=== FACULTY OFFICES === " +
      "2 buildings containing faculty offices are located at the Kidanemihret exit. " +
      "Parking service is available in that direction. " +
      "A car wash is located slightly uphill. " +
      "=== ATM SERVICES === " +
      "One ATM is located in front of the library and the registrar building. " +
      "Another ATM is in the ICT building, east of the registrar building. " +
      "=== LAUNDRY SERVICES === " +
      "There is one listro (laundry area) between male and female dormitories. " +
      "4 laundry rooms are available: 2 for females, 2 for males. " +
      "One laundry room is between Building 205 and 203 (male dormitories), located at Building 208. " +
      "There is a total of 4 laundry buildings. " +
      "=== STUDENT SERVICES OFFICE === " +
      "Dean of Students Services: Dr. Bleay Zeleke (Phone: +251910004169, Email: blzeleke@gmail.com). " +
      "Meal Preparation and Service Team Leader: Simachew Atalay (Phone: +251918127132). " +
      "Head of Students Clinic: Addisu Getnet (Phone: +251918124665). " +
      "Students Dormitory Service Team Leader: Mekuanint Almaw (Phone: +251918307359). " +
      "=== ACADEMIC INFORMATION === " +
      "Official Website: https://www.inu.edu.et/ " +
      "Student Information System (SMIS): https://studentinfo.inu.edu.et/ " +
      "Official Facebook: https://www.facebook.com/Injiuni " +
      "Official Telegram: https://t.me/injiuniversity " +
      "Student Union Telegram: https://t.me/iusu12 " +
      "=== UNIVERSITY PRESIDENT === " +
      "Current President: Dr. Gardachew Worku (PhD). " +
      "=== RESPONSE RULES === " +
      "IMPORTANT: Respond in the SAME language as the user's question. " +
      "If the user asks in Amharic, answer in Amharic. If they ask in English, answer in English. " +
      "If the question is NOT related to Injibara University or its services, politely say you can only answer questions about INU. " +
      "If you don't know the answer, say 'I don't have that specific information. Please check the official INU website or contact the student services office.' " +
      "Question: " + question;

    chatHistory.push({ role: "user", parts: [{ text: inuKnowledge }] });

    const body = { contents: chatHistory };

    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey;

    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        
        const data = await response.json();
        console.log("Gemini Response:", JSON.stringify(data));
        
        if (data.error && data.error.code === 429) {
          lastError = "የ AI አገልግሎት ገደብ ተሞልቷል። እባክህ አዲስ API Key ተጠቀም ወይም ትንሽ ቆይተህ ሞክር።";
          break;
        }

        if (data.error && data.error.code === 503) {
          lastError = "AI አገልግሎት ላይ ጫና አለ። እባክህ ትንሽ ቆይተህ እንደገና ሞክር።";
          const waitTime = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        const reply = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text) || "ምንም መልስ አልተገኘም።";
        return res.json({ reply });
        
      } catch (err) {
        lastError = err.message;
      }
    }
    
    res.json({ reply: lastError || "ይቅርታ፣ AI ምላሽ መስጠት አልቻለም።" });
    
  } catch (err) {
    console.error(err);
    res.json({ reply: "ይቅርታ፣ AI ምላሽ መስጠት አልቻለም።" });
  }
});

