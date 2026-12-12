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

// 1. አዲስ ፈተና መፍጠር (ጥያቄዎችን ጨምሮ)
app.post("/api/create-exam", async (req, res) => {
  try {
    const { course_code, verification_number, duration_minutes, batch, questions, created_by } = req.body;
    
    // ፈተና ፍጠር
    const [examResult] = await pool.query(
      "INSERT INTO exams (course_code, verification_number, duration_minutes, batch, created_by) VALUES (?, ?, ?, ?, ?)",
      [course_code, verification_number, duration_minutes, batch, created_by]
    );
    const examId = examResult.insertId;

    // ጥያቄዎችን ጨምር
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

// 2. የፈተና ዝርዝር ማምጣት (ለተማሪ)
app.get("/api/exams", async (req, res) => {
  try {
    const { batch } = req.query;
    const [rows] = await pool.query("SELECT * FROM exams WHERE batch = ?", [batch]);
    res.json({ exams: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch exams." });
  }
});

// 3. የፈተና ጥያቄዎችን ማምጣት
app.get("/api/exam-questions/:examId", async (req, res) => {
  try {
    const { examId } = req.params;
    const [rows] = await pool.query("SELECT * FROM questions WHERE exam_id = ?", [examId]);
    res.json({ questions: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch questions." });
  }
});

// 4. የውጤት ማስገቢያ (Teacher)
app.post("/api/save-grades", async (req, res) => {
  try {
    const { student_id, course_code, mid_score, assignment_score, final_score, semester } = req.body;
    
    // ውጤት ካለ አዘምን፣ ከሌለ ጨምር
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

// 5. የተማሪ ውጤት ማምጣት
app.get("/api/student-grades-list/:institutionId", async (req, res) => {
  try {
    const { institutionId } = req.params;
    const [rows] = await pool.query(
      "SELECT g.*, u.full_name, u.institution_id FROM grades g JOIN users u ON g.student_id = u.user_id WHERE u.institution_id = ?",
      [institutionId]
    );
    res.json({ grades: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});

// 6. ፋይል መጫን (Upload) - ለመጀመሪያ ጊዜ በጽሑፍ ብቻ (Base64 ወይም URL)
app.post("/api/upload-file", async (req, res) => {
  try {
    const { file_name, file_path, file_type, course_code, batch, uploaded_by } = req.body;
    await pool.query(
      "INSERT INTO files (file_name, file_path, file_type, course_code, batch, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)",
      [file_name, file_path, file_type, course_code, batch, uploaded_by]
    );
    res.json({ message: "File uploaded successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to upload file." });
  }
});

// 7. የፋይል ዝርዝር ማምጣት
app.get("/api/files", async (req, res) => {
  try {
    const { batch, course_code } = req.query;
    let query = "SELECT * FROM files WHERE 1=1";
    let params = [];
    if (batch) { query += " AND batch = ?"; params.push(batch); }
    if (course_code) { query += " AND course_code = ?"; params.push(course_code); }
    
    const [rows] = await pool.query(query, params);
    res.json({ files: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch files." });
  }
});


// ==========================================
// 📤 Upload File & 📝 Create Exam
// ==========================================



// 1. ፋይል መጫን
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

// 2. ፈተና መፍጠር
app.post("/api/create-exam", async (req, res) => {
  try {
    const { course_code, verification_number, duration_minutes, batch, created_by } = req.body;
    
    const [result] = await pool.query(
      "INSERT INTO exams (course_code, verification_number, duration_minutes, batch, created_by) VALUES (?, ?, ?, ?, ?)",
      [course_code, verification_number, duration_minutes, batch, created_by]
    );

    res.json({ message: "Exam created successfully!", exam_id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create exam." });
  }
});


// ==========================================
// 📝 የፈተና እና የፋይል አስተዳደር Routes
// ==========================================

// 1. አዲስ ፈተና መፍጠር (ጥያቄዎችን ጨምሮ)
app.post("/api/create-exam", async (req, res) => {
  try {
    const { course_code, verification_number, duration_minutes, batch, questions, created_by } = req.body;
    
    const [examResult] = await pool.query(
      "INSERT INTO exams (course_code, verification_number, duration_minutes, batch, created_by) VALUES (?, ?, ?, ?, ?)",
      [course_code, verification_number, duration_minutes, batch, created_by]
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

