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
    
    const [existingCollege] = await pool.query("SELECT * FROM colleges WHERE college_name = ? AND dean_id IS NOT NULL", [college_name]);
    if (existingCollege.length > 0) {
      return res.status(400).json({ error: "This college already has a Dean." });
    }

    const [collegeResult] = await pool.query(
      "INSERT INTO colleges (college_name, dean_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE dean_id = VALUES(dean_id)",
      [college_name, dean_id]
    );
    
    let collegeId = collegeResult.insertId;
    if (collegeResult.affectedRows === 0) {
      const [col] = await pool.query("SELECT college_id FROM colleges WHERE college_name = ?", [college_name]);
      collegeId = col[0].college_id;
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
    
    const [existing] = await pool.query("SELECT * FROM departments WHERE dept_name = ? AND college_id = ?", [dept_name, college_id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "This department already exists in your college." });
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
    
    // ዲፓርትመንቱ ቀድሞ ሄድ እንዳለው አረጋግጥ
    const [existingDept] = await pool.query("SELECT * FROM departments WHERE dept_name = ? AND head_id IS NOT NULL", [dept_name]);
    if (existingDept.length > 0) {
      return res.status(400).json({ error: "This department already has a Head." });
    }

    // ዲፓርትመንቱን አግኝ ወይም ፍጠር
    const [deptResult] = await pool.query(
      "INSERT INTO departments (dept_name, college_id, head_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE head_id = VALUES(head_id)",
      [dept_name, college_id, head_id]
    );

    let deptId = deptResult.insertId;
    if (deptResult.affectedRows === 0) {
      const [dep] = await pool.query("SELECT dept_id FROM departments WHERE dept_name = ?", [dept_name]);
      deptId = dep[0].dept_id;
    }

    // ሄዱን መዝግብ
    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, college_id, password_hash) VALUES (?, ?, 'head', ?, ?, ?)",
      [head_id, head_name, deptId, college_id, password]
    );

    res.json({ message: "Head registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to register head." });
  }
});

// 7. ማስታወቂያ መልቀቅ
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

// 8. የፕሮፋይል ማስተካከያ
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

// 9. የዲን ዲፓርትመንቶች ዝርዝር
app.get("/api/dean/departments", async (req, res) => {
  try {
    const { college_id } = req.query;
    const [rows] = await pool.query("SELECT * FROM departments WHERE college_id = ?", [college_id]);
    res.json({ departments: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch departments." });
  }
});

// 10. የተጠቃሚዎች ዝርዝር (Manage Users)
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT user_id, institution_id, full_name, role FROM users");
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// 11. ተጠቃሚ ማጥፋት
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM users WHERE user_id = ?", [id]);
    res.json({ message: "User deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user." });
  }
});

// 12. የኮሌጆች ዝርዝር (ለ Dropdown)
app.get("/api/colleges", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM colleges");
    res.json({ colleges: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch colleges." });
  }
});

// ሰርቨር ማስጀመር
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});