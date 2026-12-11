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
    const { college_name, dean_name } = req.body;
    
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
    const { teacher_name, teacher_id, password, dept_name, college_id } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [teacher_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, college_id, password_hash) VALUES (?, ?, 'teacher', (SELECT dept_id FROM departments WHERE dept_name = ?), ?, ?)",
      [teacher_id, teacher_name, dept_name, college_id, password]
    );

    res.json({ message: "Teacher registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register teacher." });
  }
});

// 8. ማስታወቂያ መልቀቅ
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

// 9. የፕሮፋይል ማስተካከያ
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

// 10. የዲን ዲፓርትመንቶች ዝርዝር
app.get("/api/dean/departments", async (req, res) => {
  try {
    const { college_id } = req.query;
    const [rows] = await pool.query("SELECT * FROM departments WHERE college_id = ?", [college_id]);
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 11. የተጠቃሚዎች ዝርዝር (Manage Users)
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT user_id, institution_id, full_name, role FROM users");
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// 12. ተጠቃሚ ማጥፋት
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM users WHERE user_id = ?", [id]);
    res.json({ message: "User deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user." });
  }
});

// 13. የኮሌጆች ዝርዝር (ለ Dropdown)
app.get("/api/colleges", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM colleges");
    res.json({ colleges: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch colleges." });
  }
});

// 14. የዲፓርትመንት ዝርዝር (ለ Dropdown)
app.get("/api/departments", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM departments");
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 15. የኮርስ መመዝገቢያ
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

// 16. የተማሪ መመዝገቢያ
app.post("/api/register-student", async (req, res) => {
  try {
    const { student_name, student_id, password, dept_name } = req.body;
    
    const [existing] = await pool.query("SELECT * FROM users WHERE institution_id = ?", [student_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This ID is already registered." });
    }

    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, password_hash) VALUES (?, ?, 'student', (SELECT dept_id FROM departments WHERE dept_name = ?), ?)",
      [student_id, student_name, dept_name, password]
    );

    res.json({ message: "Student registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register student." });
  }
});

// 17. ኮርስ ለመምህር መመደብ
app.post("/api/assign-course", async (req, res) => {
  try {
    const { teacher_id, course_code, dept_name } = req.body;
    
    await pool.query(
      "INSERT INTO teacher_assignments (teacher_code, course_code, dept_name) VALUES (?, ?, ?)",
      [teacher_id, course_code, dept_name]
    );

    res.json({ message: "Course assigned successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to assign course." });
  }
});

// 18. የተማሪዎች ውጤት ማየት
app.get("/api/student-grades", async (req, res) => {
  try {
    const { dept_name } = req.query;
    const [rows] = await pool.query(
      "SELECT u.full_name, u.institution_id, g.score, g.grade FROM grades g JOIN users u ON g.student_id = u.user_id WHERE u.dept_id = (SELECT dept_id FROM departments WHERE dept_name = ?)",
      [dept_name]
    );
    res.json({ grades: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
// 19. የባጅ (Batch) ዝርዝር
app.get("/api/batches", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DISTINCT batch FROM users WHERE batch IS NOT NULL");
    res.json({ batches: rows.map(r => r.batch) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch batches." });
  }
});

// 20. በባጅ የተመዘገቡ ተማሪዎች
app.get("/api/students-by-batch", async (req, res) => {
  try {
    const { batch } = req.query;
    const [rows] = await pool.query(
      "SELECT user_id, institution_id, full_name, batch, semester FROM users WHERE role = 'student' AND batch = ?",
      [batch]
    );
    res.json({ students: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

// 21. የተማሪ ውጤት ማየት (Batch ያለው)
app.get("/api/student-grades-by-batch", async (req, res) => {
  try {
    const { batch, dept_id } = req.query;
    const [rows] = await pool.query(
      "SELECT u.full_name, u.institution_id, u.batch, g.score, g.grade, c.course_code FROM users u LEFT JOIN grades g ON u.user_id = g.student_id LEFT JOIN courses c ON g.course_id = c.course_id WHERE u.role = 'student' AND u.batch = ? AND u.dept_id = ?",
      [batch, dept_id]
    );
    res.json({ grades: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});

// 19. የባጅ (Batch) ዝርዝር
app.get("/api/batches", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DISTINCT batch FROM users WHERE batch IS NOT NULL");
    res.json({ batches: rows.map(r => r.batch) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch batches." });
  }
});

// 20. በባጅ የተመዘገቡ ተማሪዎች
app.get("/api/students-by-batch", async (req, res) => {
  try {
    const { batch } = req.query;
    const [rows] = await pool.query(
      "SELECT user_id, institution_id, full_name, batch, semester FROM users WHERE role = 'student' AND batch = ?",
      [batch]
    );
    res.json({ students: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

// 21. የተማሪ ውጤት ማየት (Batch ያለው)
app.get("/api/student-grades-by-batch", async (req, res) => {
  try {
    const { batch, dept_id } = req.query;
    const [rows] = await pool.query(
      "SELECT u.full_name, u.institution_id, u.batch, g.score, g.grade, c.course_code FROM users u LEFT JOIN grades g ON u.user_id = g.student_id LEFT JOIN courses c ON g.course_id = c.course_id WHERE u.role = 'student' AND u.batch = ? AND u.dept_id = ?",
      [batch, dept_id]
    );
    res.json({ grades: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch grades." });
  }
});
