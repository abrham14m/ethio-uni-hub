require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "inu_secret_2026";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "50mb" }));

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


// ================= SINGLE ACTIVE SESSION HELPERS =================
function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

async function deactivateOldSessions(userId) {
  try {
    await pool.query("UPDATE active_sessions SET is_active = 0 WHERE user_id = ?", [userId]);
  } catch (err) {
    console.error("Deactivate sessions error:", err);
  }
}

async function saveActiveSession(userId, token, deviceInfo, ipAddress) {
  try {
    const tokenHash = hashToken(token);
    await pool.query(
      `INSERT INTO active_sessions (user_id, token_hash, device_info, ip_address, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), device_info = VALUES(device_info), ip_address = VALUES(ip_address), is_active = 1, last_active = CURRENT_TIMESTAMP`,
      [userId, tokenHash, deviceInfo || null, ipAddress || null]
    );
  } catch (err) {
    console.error("Save session error:", err);
  }
}

async function isTokenActive(userId, token) {
  try {
    const tokenHash = hashToken(token);
    const [rows] = await pool.query(
      "SELECT session_id FROM active_sessions WHERE user_id = ? AND token_hash = ? AND is_active = 1 LIMIT 1",
      [userId, tokenHash]
    );
    return rows.length > 0;
  } catch (err) {
    console.error("Check session error:", err);
    return false;
  }
}

// ================= EXAM DEVICE FINGERPRINT =================
function getDeviceFingerprint(req) {
  const userAgent = req.headers["user-agent"] || "unknown";
  const ip = req.ip || req.connection?.remoteAddress || "unknown";
  const acceptLang = req.headers["accept-language"] || "";
  return crypto.createHash("sha256").update(`${userAgent}|${ip}|${acceptLang}`).digest("hex");
}
// 1. የጤና ማረጋገጫ
app.get("/api/health", (req, res) => res.json({ ok: true }));

// 2. የመግቢያ አድራሻ (Login)
app.post("/api/login", async (req, res) => {
  try {
    const { institution_id, password } = req.body;
    if (!institution_id || !password) {
      return res.status(400).json({ error: "Institution ID and password are required." });
    }

    const [rows] = await pool.query(
      "SELECT * FROM users WHERE institution_id = ? LIMIT 1",
      [String(institution_id).trim()]
    );
    const user = rows[0];

    if (!user || user.password_hash !== String(password)) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    // የቆየውን ሴሽን ማብቃት (አንድ ተጠቃሚ አንድ ጊዜ ብቻ)
    await deactivateOldSessions(user.user_id);

    const token = jwt.sign(
      {
        id: user.user_id,
        role: user.role,
        college_id: user.college_id || null,
        dept_id: user.dept_id || null,
      },
      JWT_SECRET
    );

    const deviceInfo = req.headers["user-agent"] || "Unknown Device";
    const ipAddress = req.ip || req.connection?.remoteAddress || "Unknown IP";

    await saveActiveSession(user.user_id, token, deviceInfo, ipAddress);

    res.json({ token, user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed: " + err.message });
  }
});

// ================= AUTH MIDDLEWARE (SINGLE SESSION CHECK) =================
async function verifyActiveSession(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided." });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired token." });
    }

    const active = await isTokenActive(decoded.id, token);
    if (!active) {
      return res.status(401).json({ error: "Session expired or logged in from another device. Please login again." });
    }

    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(500).json({ error: "Auth check failed." });
  }
}
// 3. AI Chat













// ================= AI CHAT (TEXT) =================


// ================= VOICE CHAT (AUDIO -> GEMINI) =================



// ================= AI CHAT (TEXT) =================


// ================= VOICE CHAT (AUDIO -> GEMINI) =================


// ================= TELEGRAM BOT =================
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API_BASE = process.env.API_BASE || "https://ethio-uni-backend.onrender.com/api";
let lastUpdateId = 0;

async function tgApi(method, payload) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {})
    });
    return res.json();
  } catch (err) {
    console.error("Telegram API error:", err);
    return { ok: false };
  }
}

async function handleUpdate(update) {
  const msg = update.message;
  if (!msg || !msg.chat || !msg.text) return;
  const chatId = msg.chat.id;
  const text = msg.text.trim();

  if (text === "/start") {
    await tgApi("sendMessage", {
      chat_id: chatId,
      text:
        "እንኳን ደህና መጡ ወደ INU Hub Telegram Bot!\nWelcome to INU Hub Telegram Bot!\n\n" +
        "1. የተማሪ መታወቂያዎን ብቻ ይላኩ (ለምሳሌ: INU1600702) — ሁሉንም ውጤቶችዎን ያገኛሉ።\n" +
        "   Send your Student ID only (e.g., INU1600702) to get all your grades.\n" +
        "2. የኮርስ ኮድ እና መታወቂያ ይላኩ (ለምሳሌ: ITec3056 INU1600702) — የተወሰነ ኮርስ ውጤት።\n" +
        "3. ስለ ዜና ለማየት 'news' ወይም 'ዜና' ይላኩ።\n" +
        "4. ማንኛውንም ጥያቄ በአማርኛ ወይም English ይጠይቁ — AI ረዳቱ ይመልሳል።",
    });
    return;
  }

  await tgApi("sendChatAction", { chat_id: chatId, action: "typing" });

  const lowerText = text.toLowerCase();
  const isNewsQuery = lowerText.includes("news") || text.includes("ዜና") || lowerText.includes("announcement") || text.includes("ማስታወቂያ");

  if (isNewsQuery) {
    try {
      const [newsRows] = await pool.query("SELECT title, content, created_by_code, created_at FROM news ORDER BY created_at DESC");
      if (newsRows.length === 0) {
        await tgApi("sendMessage", { chat_id: chatId, text: "ምንም ዜና አልተለቀቀም። / No news posted yet." });
      } else {
        let newsMsg = `📰 ሁሉም የኢንጅባራ ዩኒቨርሲቲ ዜናዎች (${newsRows.length}):\n\n`;
        newsRows.forEach((n, i) => {
          newsMsg += `${i + 1}. ${n.title}\n${n.content}\n(በ ${n.created_by_code || "Admin"} | ${n.created_at || ""})\n\n`;
        });
        const chunks = newsMsg.match(/[\s\S]{1,4000}/g) || [newsMsg];
        for (const chunk of chunks) {
          await tgApi("sendMessage", { chat_id: chatId, text: chunk });
        }
      }
      return;
    } catch (err) {
      console.error("Telegram news error:", err);
    }
  }

  const isStudentIdOnly = /^[a-zA-Z0-9]+$/.test(text) && !text.includes(" ");
  if (isStudentIdOnly) {
    try {
      const res = await fetch(API_BASE + "/telegram/student-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: text }),
      });
      const data = await res.json();
      if (data.success) {
        let reply = `ሰላም ${data.student.full_name}!\n\n📚 ሁሉም ውጤቶችህ:\n\n`;
        if (data.grades.length > 0) {
          data.grades.forEach((g) => {
            reply += `📖 ${g.course_code}:\n   መሀል: ${g.mid} | ስራ: ${g.assignment} | ፍጻሜ: ${g.final}\n\n`;
          });
        } else {
          reply += "ምንም ውጤት አልተመዘገበም።";
        }
        await tgApi("sendMessage", { chat_id: chatId, text: reply });
        return;
      } else {
        await tgApi("sendMessage", { chat_id: chatId, text: "የተማሪ መታወቂያ አልተገኘም።" });
        return;
      }
    } catch (err) {
      console.error("Bot grade lookup error:", err);
    }
  }

  const parts = text.split(/\s+/);
  if (parts.length === 2) {
    const courseCode = parts[0];
    const studentId = parts[1];
    try {
      const res = await fetch(API_BASE + "/telegram/student-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: studentId, course_code: courseCode }),
      });
      const data = await res.json();
      if (data.success) {
        let reply = `ሰላም ${data.student.full_name}!\n\n📚 የ ${courseCode} ውጤት:\n\n`;
        data.grades.forEach((g) => {
          reply += `📖 ${g.course_code}:\n   መሀል: ${g.mid} | ስራ: ${g.assignment} | ፍጻሜ: ${g.final}\n`;
        });
        await tgApi("sendMessage", { chat_id: chatId, text: reply });
        return;
      } else {
        await tgApi("sendMessage", { chat_id: chatId, text: "የተማሪ መታወቂያ ወይም የኮርስ ኮድ አልተገኘም።" });
        return;
      }
    } catch (err) {
      console.error("Bot course grade error:", err);
    }
  }

  try {
    const res = await fetch(API_BASE + "/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, userRole: "student", userName: "Telegram User" }),
    });
    const data = await res.json();
    await tgApi("sendMessage", { chat_id: chatId, text: data.reply || "ምንም መልስ አልተገኘም።" });
  } catch (err) {
    console.error("Bot AI error:", err);
    await tgApi("sendMessage", { chat_id: chatId, text: "ስህተት ተፈጥሯል።" });
  }
}

async function startPolling() {
  console.log("🤖 Telegram Bot polling started...");
  while (true) {
    try {
      const data = await tgApi("getUpdates", { offset: lastUpdateId + 1, timeout: 25 });
      if (data.ok && data.result) {
        for (const upd of data.result) {
          lastUpdateId = upd.update_id;
          await handleUpdate(upd);
        }
      }
    } catch (err) {
      console.error("Polling error:", err);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

// Self-Ping Keep Alive
const RENDER_EXTERNAL_URL = process.env.RENDER_EXTERNAL_URL || "https://ethio-uni-backend.onrender.com";
setInterval(async () => {
  try {
    const res = await fetch(`${RENDER_EXTERNAL_URL}/api/health`);
    console.log(`🔁 Self-ping status: ${res.status}`);
  } catch (err) {
    console.error("Self-ping failed:", err.message);
  }
}, 10 * 60 * 1000);


// ================= TELEGRAM STUDENT GRADES API =================
app.post("/api/telegram/student-grades", async (req, res) => {
  try {
    const { student_id, course_code } = req.body;
    if (!student_id) return res.status(400).json({ error: "Student ID is required." });

    const cleanId = String(student_id).trim();

    const [users] = await pool.query(
      "SELECT user_id, full_name, institution_id FROM users WHERE institution_id = ? AND role = 'student' LIMIT 1",
      [cleanId]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, error: "Student not found." });
    }

    let query = "SELECT course_code, mid, assignment, final FROM grades WHERE student_id = ?";
    let params = [cleanId];

    if (course_code && String(course_code).trim() !== "") {
      query += " AND LOWER(TRIM(course_code)) = LOWER(?)";
      params.push(String(course_code).trim());
    }

    const [grades] = await pool.query(query, params);

    if (grades.length === 0) {
      return res.status(404).json({
        success: false,
        error: "No grades found for this student/course.",
        student: users[0]
      });
    }

    res.json({ success: true, student: users[0], grades });
  } catch (err) {
    console.error("Telegram student grades error:", err);
    res.status(500).json({ error: "Failed to fetch student grades: " + err.message });
  }
});


// ================= TEACHER: STUDENTS BY BATCH =================
app.get("/api/teacher/students-by-batch", async (req, res) => {
  try {
    const { batch, semester, teacher_id, dept_id } = req.query;
    if (!batch) return res.json({ students: [] });

    let query = "SELECT user_id, full_name, institution_id, batch, semester, dept_id FROM users WHERE role = 'student' AND batch = ?";
    let params = [String(batch).trim()];

    if (teacher_id) {
      const [teacherRows] = await pool.query(
        "SELECT dept_id FROM users WHERE institution_id = ? LIMIT 1",
        [String(teacher_id).trim()]
      );
      if (teacherRows.length > 0 && teacherRows[0].dept_id) {
        query += " AND dept_id = ?";
        params.push(teacherRows[0].dept_id);
      }
    } else if (dept_id) {
      query += " AND dept_id = ?";
      params.push(Number(dept_id));
    }

    if (semester && String(semester).trim() !== "") {
      query += " AND semester = ?";
      params.push(String(semester).trim());
    }

    const [rows] = await pool.query(query, params);
    res.json({ students: rows || [] });
  } catch (err) {
    console.error("students-by-batch error:", err);
    res.status(500).json({ error: "Failed to fetch students: " + err.message });
  }
});


// ================= AI CHAT (TEXT) =================
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, userRole, userName } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!apiKey) return res.status(500).json({ error: "Gemini API key is missing." });

    let dbContext = "";
    try {
      const [news] = await pool.query(
        "SELECT title, content, created_by_code, created_at FROM news ORDER BY created_at DESC"
      );
      const newsText = news
        .map((n, i) => `[News ${i + 1}] ${n.title} (${n.created_at || ""}): ${n.content}`)
        .join("\n");
      dbContext = `All INU News (${news.length} total):\n${news.length > 0 ? newsText : "No news yet."}`;
    } catch (dbErr) {
      console.error("Could not fetch DB context:", dbErr);
    }

    const isAmharic = /[\u1200-\u137F]/.test(message);
    const langInstruction = isAmharic
      ? "The user asked in Amharic. Respond ONLY in clear Amharic."
      : "The user asked in English. Respond ONLY in clear English.";

    const systemPrompt = `You are the official AI Assistant for Injibara University (INU).
Current user: ${userName || "Guest"} (Role: ${userRole || "Student"}).
${langInstruction}

${dbContext}

Answer accurately about Injibara University, INU Hub, exams, grades, campus life, and Telegram bot (@INU_STU_BOT).`;

    const prompt = `${systemPrompt}\n\nUser Question: ${message}`;
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    const geminiRes = await fetch(geminiUrl, {
      signal: controller.signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
      }),
    });

    clearTimeout(timeoutId);
    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error("Gemini API error:", geminiData);
      return res.status(500).json({ error: "Gemini API returned an error." });
    }

    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate a response.";
    res.json({ reply });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: "AI chat failed: " + err.message });
  }
});

// ================= VOICE CHAT (AUDIO -> GEMINI) =================
app.post("/api/ai/voice-chat", async (req, res) => {
  try {
    const { audioBase64, mimeType, userRole, userName } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!apiKey) return res.status(500).json({ error: "Gemini API key is missing." });
    if (!audioBase64) return res.status(400).json({ error: "Audio data is required." });

    let cleanMime = String(mimeType || "audio/webm").split(";")[0].trim();
    if (!cleanMime) cleanMime = "audio/webm";

    let dbContext = "";
    try {
      const [news] = await pool.query(
        "SELECT title, content, created_by_code, created_at FROM news ORDER BY created_at DESC"
      );
      const newsText = news
        .map((n, i) => `[News ${i + 1}] ${n.title} (${n.created_at || ""}): ${n.content}`)
        .join("\n");
      dbContext = `All INU News (${news.length} total):\n${news.length > 0 ? newsText : "No news yet."}`;
    } catch (e) {}

    const systemPrompt = `You are the official AI Assistant for Injibara University (INU).
User: ${userName || "Guest"} (Role: ${userRole || "Student"}).
${dbContext}
Listen to the voice message and reply in the same language (Amharic or English).`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const body = {
      contents: [
        {
          role: "user",
          parts: [
            { text: systemPrompt },
            {
              inline_data: {
                mime_type: cleanMime,
                data: audioBase64
              }
            }
          ]
        }
      ],
      generationConfig: { maxOutputTokens: 2048, temperature: 0.7 }
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    const geminiRes = await fetch(geminiUrl, {
      signal: controller.signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    clearTimeout(timeoutId);
    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error("Gemini voice error:", geminiData);
      return res.status(500).json({
        error: "Gemini API error: " + (geminiData?.error?.message || "Unknown error")
      });
    }

    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate a response.";
    res.json({ reply });
  } catch (err) {
    console.error("Voice chat error:", err);
    res.status(500).json({ error: "Voice chat failed: " + err.message });
  }
});

// ================= HEAD: STUDENTS BY BATCH =================
app.get("/api/head/students-by-batch", async (req, res) => {
  try {
    const { batch, semester, dept_id } = req.query;
    if (!batch || !dept_id) return res.json({ students: [] });

    let query = "SELECT user_id, full_name, institution_id, batch, semester, dept_id FROM users WHERE role = 'student' AND batch = ? AND dept_id = ?";
    let params = [String(batch).trim(), Number(dept_id)];

    if (semester && String(semester).trim() !== "") {
      query += " AND semester = ?";
      params.push(String(semester).trim());
    }

    const [rows] = await pool.query(query, params);
    res.json({ students: rows || [] });
  } catch (err) {
    console.error("Head students error:", err);
    res.status(500).json({ error: "Failed to fetch head students: " + err.message });
  }
});

// ================= COLLEGES =================
app.get("/api/colleges", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT college_id, college_name, dean_id FROM colleges ORDER BY college_id ASC");
    res.json({ colleges: rows || [] });
  } catch (err) {
    console.error("Fetch colleges error:", err);
    res.status(500).json({ error: "Failed to fetch colleges: " + err.message });
  }
});

// ================= DEAN: DEPARTMENTS =================
app.get("/api/dean/departments", async (req, res) => {
  try {
    const { college_id } = req.query;
    const [rows] = await pool.query(
      "SELECT dept_id, dept_name, college_id, head_id FROM departments WHERE college_id = ? ORDER BY dept_name ASC",
      [college_id]
    );
    res.json({ departments: rows || [] });
  } catch (err) {
    console.error("Fetch departments error:", err);
    res.status(500).json({ error: "Failed to fetch departments: " + err.message });
  }
});

// ================= COURSES LIST =================
app.get("/api/courses-list", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM courses ORDER BY course_code ASC");
    res.json({ courses: rows || [] });
  } catch (err) {
    console.error("Fetch courses error:", err);
    res.status(500).json({ error: "Failed to fetch courses: " + err.message });
  }
});

// ================= USERS =================
app.get("/api/users", async (req, res) => {
  try {
    const { role, dept_id } = req.query;
    let query = "SELECT user_id, institution_id, full_name, role, dept_id, batch, semester FROM users WHERE 1=1";
    let params = [];

    if (role) {
      query += " AND role = ?";
      params.push(role);
    }
    if (dept_id) {
      query += " AND dept_id = ?";
      params.push(Number(dept_id));
    }

    const [rows] = await pool.query(query, params);
    res.json({ users: rows || [] });
  } catch (err) {
    console.error("Fetch users error:", err);
    res.status(500).json({ error: "Failed to fetch users: " + err.message });
  }
});

// ================= DELETE USER =================
app.delete("/api/users/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM users WHERE user_id = ?", [req.params.id]);
    res.json({ message: "User deleted!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user." });
  }
});

// ================= REGISTER COLLEGE =================
app.post("/api/register-college", async (req, res) => {
  try {
    const { college_name } = req.body;
    const [existing] = await pool.query("SELECT * FROM colleges WHERE college_name = ?", [college_name]);
    if (existing.length > 0) return res.status(400).json({ error: "This college already exists." });
    await pool.query("INSERT INTO colleges (college_name) VALUES (?)", [college_name]);
    res.json({ message: "College registered successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to register college." }); }
});

// ================= REGISTER DEAN =================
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
  } catch (err) { res.status(500).json({ error: "Failed to register dean." }); }
});

// ================= REGISTER DEPARTMENT =================
app.post("/api/register-department", async (req, res) => {
  try {
    const { dept_name, college_id } = req.body;
    const [existing] = await pool.query("SELECT * FROM departments WHERE dept_name = ?", [dept_name]);
    if (existing.length > 0) return res.status(400).json({ error: "This department already exists." });
    await pool.query("INSERT INTO departments (dept_name, college_id) VALUES (?, ?)", [dept_name, college_id]);
    res.json({ message: "Department registered successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to register department." }); }
});

// ================= REGISTER HEAD =================
app.post("/api/register-head", async (req, res) => {
  try {
    const { head_name, head_id, password, dept_id, college_id } = req.body;
    if (!dept_id) return res.status(400).json({ error: "Department ID is required." });

    const [existingDept] = await pool.query("SELECT * FROM departments WHERE dept_id = ? AND head_id IS NOT NULL", [dept_id]);
    if (existingDept.length > 0) return res.status(400).json({ error: "This department already has a Head." });

    await pool.query("UPDATE departments SET head_id = ? WHERE dept_id = ?", [head_id, dept_id]);
    await pool.query(
      "INSERT INTO users (institution_id, full_name, role, dept_id, college_id, password_hash) VALUES (?, ?, 'head', ?, ?, ?)",
      [head_id, head_name, dept_id, college_id, password]
    );
    res.json({ message: "Head registered successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to register head." }); }
});

// ================= REGISTER TEACHER =================
app.post("/api/register-teacher", async (req, res) => {
  try {
    const { teacher_name, teacher_id, password, dept_id } = req.body;
    await pool.query("INSERT INTO users (institution_id, full_name, role, dept_id, password_hash) VALUES (?, ?, 'teacher', ?, ?)", [teacher_id, teacher_name, dept_id, password]);
    res.json({ message: "Teacher registered!" });
  } catch (err) { res.status(500).json({ error: "Failed to register teacher." }); }
});

// ================= REGISTER STUDENT =================
app.post("/api/register-student", async (req, res) => {
  try {
    const { student_name, student_id, password, dept_id, batch, semester } = req.body;
    if (!dept_id) return res.status(400).json({ error: "Department ID is required." });
    await pool.query("INSERT INTO users (institution_id, full_name, role, dept_id, batch, semester, password_hash) VALUES (?, ?, 'student', ?, ?, ?, ?)", [student_id, student_name, dept_id, batch, semester, password]);
    res.json({ message: "Student registered!" });
  } catch (err) { res.status(500).json({ error: "Failed to register student." }); }
});

// ================= REGISTER COURSE =================
app.post("/api/register-course", async (req, res) => {
  try {
    const { course_code, course_name, credit_hours, dept_id } = req.body;
    await pool.query("INSERT INTO courses (course_code, course_name, credit_hours, dept_id) VALUES (?, ?, ?, ?)", [course_code, course_name, credit_hours, dept_id]);
    res.json({ message: "Course registered!" });
  } catch (err) { res.status(500).json({ error: "Failed to register course." }); }
});

// ================= ASSIGN COURSE =================
app.post("/api/assign-course", async (req, res) => {
  try {
    const { teacher_id, course_code, dept_id, batch, semester } = req.body;
    if (!teacher_id || !course_code || !batch || !semester) {
      return res.status(400).json({ error: "Teacher ID, Course Code, Batch, and Semester are required." });
    }
    await pool.query(
      "INSERT INTO teacher_assignments (teacher_code, course_code, dept_id, batch, semester) VALUES (?, ?, ?, ?, ?)",
      [String(teacher_id).trim(), String(course_code).trim(), Number(dept_id) || null, String(batch).trim(), String(semester).trim()]
    );
    res.json({ message: "Course assigned successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to assign course: " + err.message }); }
});

// ================= POST NEWS =================
app.post("/api/post-news", async (req, res) => {
  try {
    const { title, content, author } = req.body;
    if (!title || !content) return res.status(400).json({ error: "Required fields missing." });
    await pool.query("INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)", [title, content, author || "Admin"]);
    res.json({ message: "News posted!" });
  } catch (err) { res.status(500).json({ error: "Failed to post news." }); }
});

// ================= UPDATE PROFILE =================
app.put("/api/update-profile", async (req, res) => {
  try {
    const { full_name, password, user_id } = req.body;
    if (!user_id) return res.status(400).json({ error: "User ID is required." });
    if (password && String(password).trim() !== "") {
      await pool.query("UPDATE users SET full_name = ?, password_hash = ? WHERE user_id = ?", [full_name, String(password).trim(), user_id]);
    } else {
      await pool.query("UPDATE users SET full_name = ? WHERE user_id = ?", [full_name, user_id]);
    }
    res.json({ message: "Profile updated successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to update profile: " + err.message }); }
});

// ================= STUDENT CHAT HISTORY =================
app.post("/api/student/save-chat", async (req, res) => {
  try {
    const { student_id, role, message } = req.body;
    await pool.query("INSERT INTO chat_history (student_id, role, message) VALUES (?, ?, ?)", [student_id, role, message]);
    res.json({ message: "Chat saved!" });
  } catch (err) { res.status(500).json({ error: "Failed to save chat." }); }
});

app.get("/api/student/chat-history", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT role, message FROM chat_history WHERE student_id = ? ORDER BY created_at ASC", [req.query.student_id]);
    res.json({ history: rows || [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch chat." }); }
});

app.delete("/api/student/chat-history", async (req, res) => {
  try {
    await pool.query("DELETE FROM chat_history WHERE student_id = ?", [req.query.student_id]);
    res.json({ message: "Chat cleared!" });
  } catch (err) { res.status(500).json({ error: "Failed to clear chat." }); }
});

// ================= TEACHER: MY COURSES =================
app.get("/api/teacher/my-courses", async (req, res) => {
  try {
    const { teacher_id } = req.query;
    if (!teacher_id) return res.json({ courses: [] });
    const cleanId = String(teacher_id).trim();

    const [rows] = await pool.query(
      `SELECT ta.course_code, MAX(c.course_name) AS course_name, MAX(c.credit_hours) AS credit_hours, MAX(ta.batch) AS batch
       FROM teacher_assignments ta
       LEFT JOIN courses c ON ta.course_code = c.course_code
       WHERE ta.teacher_code = ?
       GROUP BY ta.course_code
       ORDER BY ta.course_code ASC`,
      [cleanId]
    );

    if (rows.length > 0) return res.json({ courses: rows });

    const [teacherRows] = await pool.query("SELECT dept_id FROM users WHERE institution_id = ? LIMIT 1", [cleanId]);
    if (teacherRows.length > 0 && teacherRows[0].dept_id) {
      const [deptCourses] = await pool.query("SELECT course_code, course_name, credit_hours FROM courses WHERE dept_id = ? ORDER BY course_code ASC", [teacherRows[0].dept_id]);
      return res.json({ courses: deptCourses });
    }
    res.json({ courses: [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch teacher courses: " + err.message }); }
});

// ================= TEACHER: STUDENTS =================
app.get("/api/teacher/students", async (req, res) => {
  try {
    const { teacher_id } = req.query;
    if (!teacher_id) return res.json({ students: [] });
    const [teacherRows] = await pool.query("SELECT dept_id FROM users WHERE institution_id = ? LIMIT 1", [String(teacher_id).trim()]);
    if (teacherRows.length === 0 || !teacherRows[0].dept_id) return res.json({ students: [] });

    const [rows] = await pool.query(
      "SELECT user_id, full_name, institution_id, batch, semester FROM users WHERE role = 'student' AND dept_id = ? ORDER BY full_name ASC",
      [teacherRows[0].dept_id]
    );
    res.json({ students: rows || [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch students: " + err.message }); }
});

// ================= TEACHER: CREATE EXAM =================
app.post("/api/teacher/create-exam", async (req, res) => {
  try {
    const { course_code, verification_code, teacher_id, batch, semester, duration, questions } = req.body;
    if (!course_code || !verification_code || !batch || !semester || !questions || questions.length === 0) {
      return res.status(400).json({ error: "Missing required fields." });
    }
    await pool.query(
      "INSERT INTO exams (course_code, verification_code, teacher_id, batch, semester, duration, questions) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [course_code.trim(), verification_code.trim(), teacher_id, batch.trim(), semester.trim(), Number(duration) || 30, JSON.stringify(questions)]
    );
    res.json({ message: "Exam created successfully!" });
  } catch (err) { res.status(500).json({ error: "Database error: " + err.message }); }
});

// ================= STUDENT: START EXAM =================
app.post("/api/student/start-exam", async (req, res) => {
  try {
    const { student_id, course_code, verification_code, device_id } = req.body;
    if (!student_id || !course_code || !verification_code) {
      return res.status(400).json({ error: "Student ID, Course Code, and Verification Code are required." });
    }

    const cleanStudentId = String(student_id).trim();
    const cleanCourse = String(course_code).trim();
    const cleanCode = String(verification_code).trim();
    const cleanDeviceId = String(device_id || req.headers["user-agent"] || "unknown").trim();

    const [users] = await pool.query(
      "SELECT batch, semester FROM users WHERE institution_id = ? LIMIT 1",
      [cleanStudentId]
    );
    if (users.length === 0) return res.status(404).json({ error: "Student not found." });

    const studentBatch = (users[0].batch || "").trim();
    const studentSemester = (users[0].semester || "Semester 2").trim();

    const [rows] = await pool.query(
      `SELECT * FROM exams 
       WHERE LOWER(TRIM(course_code)) = LOWER(?) 
         AND TRIM(verification_code) = ? 
         AND LOWER(TRIM(batch)) = LOWER(?) 
         AND (semester IS NULL OR TRIM(semester) = '' OR LOWER(TRIM(semester)) = LOWER(?))
       ORDER BY exam_id DESC LIMIT 1`,
      [cleanCourse, cleanCode, studentBatch, studentSemester]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, error: "Invalid code, batch, or semester mismatch." });
    }

    const examData = rows[0];

    // 1. ድጋሚ መፈተን መከልከል
    const [alreadyTaken] = await pool.query(
      "SELECT result_id FROM exam_results WHERE student_id = ? AND exam_id = ? LIMIT 1",
      [cleanStudentId, examData.exam_id]
    );
    if (alreadyTaken.length > 0) {
      return res.status(409).json({ success: false, error: "You have already taken this exam. Retaking is not allowed." });
    }

    // 2. ተማሪው በሌላ ዲቫይስ እየፈተነ መሆኑን ማረጋገጥ
    const [existingSession] = await pool.query(
      "SELECT device_fingerprint, is_active FROM exam_sessions WHERE student_id = ? AND exam_id = ? LIMIT 1",
      [cleanStudentId, examData.exam_id]
    );

    if (existingSession.length > 0) {
      if (existingSession[0].is_active === 1 && existingSession[0].device_fingerprint !== cleanDeviceId) {
        return res.status(403).json({
          success: false,
          error: "You are already taking this exam on another device. Please continue on the original device."
        });
      }
      await pool.query(
        "UPDATE exam_sessions SET device_fingerprint = ?, is_active = 1, started_at = CURRENT_TIMESTAMP WHERE student_id = ? AND exam_id = ?",
        [cleanDeviceId, cleanStudentId, examData.exam_id]
      );
    } else {
      await pool.query(
        "INSERT INTO exam_sessions (student_id, exam_id, device_fingerprint, is_active) VALUES (?, ?, ?, 1)",
        [cleanStudentId, examData.exam_id, cleanDeviceId]
      );
    }

    // ጥያቄዎችን በትክክል ማውጣት
    let rawQuestions = [];
    try {
      rawQuestions = typeof examData.questions === "string" ? JSON.parse(examData.questions) : examData.questions;
    } catch (e) {
      rawQuestions = [String(examData.questions)];
    }

    const groupedQuestions = [];
    let currentQuestion = "";
    for (let i = 0; i < rawQuestions.length; i++) {
      const item = String(rawQuestions[i]).trim();
      if (!item) continue;
      const isNewQuestion = /^\d+[\.\)\-]\s/.test(item);
      if (isNewQuestion && currentQuestion !== "") {
        groupedQuestions.push(currentQuestion.trim());
        currentQuestion = item;
      } else {
        currentQuestion += "\n" + item;
      }
    }
    if (currentQuestion.trim() !== "") groupedQuestions.push(currentQuestion.trim());

    examData.questions = groupedQuestions;
    return res.json({ success: true, exam: examData });
  } catch (err) {
    console.error("Start exam error:", err);
    res.status(500).json({ error: "Failed to start exam: " + err.message });
  }
});

// ================= STUDENT: SUBMIT EXAM =================
app.post("/api/student/submit-exam", async (req, res) => {
  try {
    const { student_id, exam_id, answers, device_id } = req.body;
    if (!student_id || !exam_id) {
      return res.status(400).json({ error: "Student ID and Exam ID are required." });
    }

    const cleanStudentId = String(student_id).trim();
    const cleanExamId = Number(exam_id);
    const cleanDeviceId = String(device_id || req.headers["user-agent"] || "unknown").trim();

    // ዲቫይስ ማረጋገጥ
    const [sessionRows] = await pool.query(
      "SELECT device_fingerprint FROM exam_sessions WHERE student_id = ? AND exam_id = ? AND is_active = 1 LIMIT 1",
      [cleanStudentId, cleanExamId]
    );
    if (sessionRows.length > 0 && sessionRows[0].device_fingerprint !== cleanDeviceId) {
      return res.status(403).json({ error: "This exam session is active on another device." });
    }

    // ድጋሚ መፈተን መከልከል
    const [existing] = await pool.query(
      "SELECT result_id FROM exam_results WHERE student_id = ? AND exam_id = ? LIMIT 1",
      [cleanStudentId, cleanExamId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: "You have already submitted this exam." });
    }

    await pool.query(
      "INSERT INTO exam_results (student_id, exam_id, answers) VALUES (?, ?, ?)",
      [cleanStudentId, cleanExamId, JSON.stringify(answers || {})]
    );

    // ሴሽኑን ማብቃት
    await pool.query(
      "UPDATE exam_sessions SET is_active = 0 WHERE student_id = ? AND exam_id = ?",
      [cleanStudentId, cleanExamId]
    );

    res.json({ message: "Exam submitted successfully!" });
  } catch (err) {
    console.error("Submit exam error:", err);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "You have already submitted this exam." });
    }
    res.status(500).json({ error: "Failed to submit exam: " + err.message });
  }
});

// ================= STUDENT: GRADES =================
app.get("/api/student/grades", async (req, res) => {
  try {
    const { student_id } = req.query;
    if (!student_id) return res.json({ grades: [] });
    const [rows] = await pool.query("SELECT course_code, mid, assignment, final FROM grades WHERE student_id = ? ORDER BY course_code ASC", [String(student_id).trim()]);
    res.json({ grades: rows || [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch grades: " + err.message }); }
});

// ================= TEACHER: ADD GRADE =================
app.post("/api/teacher/add-grade", async (req, res) => {
  try {
    const { student_id, course_code, mid, assignment, final } = req.body;
    if (!student_id || !course_code || !course_code.trim()) return res.status(400).json({ error: "Student ID and Course Code are required." });

    const safeMid = (mid === "" || mid === null || mid === undefined || isNaN(Number(mid))) ? 0 : Number(mid);
    const safeAssignment = (assignment === "" || assignment === null || assignment === undefined || isNaN(Number(assignment))) ? 0 : Number(assignment);
    const safeFinal = (final === "" || final === null || final === undefined || isNaN(Number(final))) ? 0 : Number(final);
    const cleanCourse = course_code.trim();

    const [existing] = await pool.query("SELECT * FROM grades WHERE student_id = ? AND course_code = ?", [student_id, cleanCourse]);
    if (existing.length > 0) {
      await pool.query("UPDATE grades SET mid = ?, assignment = ?, final = ? WHERE student_id = ? AND course_code = ?", [safeMid, safeAssignment, safeFinal, student_id, cleanCourse]);
    } else {
      await pool.query("INSERT INTO grades (student_id, course_code, mid, assignment, final) VALUES (?, ?, ?, ?, ?)", [student_id, cleanCourse, safeMid, safeAssignment, safeFinal]);
    }
    res.json({ message: "Grade added successfully!" });
  } catch (err) { res.status(500).json({ error: "Failed to add grade: " + err.message }); }
});

// ================= TEACHER: MY EXAMS =================
app.get("/api/teacher/my-exams", async (req, res) => {
  try {
    const { teacher_id } = req.query;
    if (!teacher_id) return res.json({ exams: [] });
    const [rows] = await pool.query("SELECT exam_id, course_code, batch, semester, created_at FROM exams WHERE teacher_id = ? ORDER BY created_at DESC", [String(teacher_id).trim()]);
    res.json({ exams: rows || [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch exams: " + err.message }); }
});

// ================= TEACHER: EXAM RESULTS =================
app.get("/api/teacher/exam-results", async (req, res) => {
  try {
    const { exam_id } = req.query;
    if (!exam_id) return res.json({ results: [] });
    const [rows] = await pool.query(
      `SELECT er.result_id, er.student_id, er.answers, er.submitted_at, COALESCE(u.full_name, er.student_id) AS full_name
       FROM exam_results er
       LEFT JOIN users u ON er.student_id = u.institution_id OR CAST(u.user_id AS CHAR) = CAST(er.student_id AS CHAR)
       WHERE er.exam_id = ? ORDER BY er.submitted_at DESC`,
      [Number(exam_id)]
    );
    const parsedResults = rows.map(r => {
      let ans = {};
      try { ans = typeof r.answers === "string" ? JSON.parse(r.answers) : (r.answers || {}); } catch (e) { ans = {}; }
      return { ...r, answers: ans };
    });
    res.json({ results: parsedResults });
  } catch (err) { res.status(500).json({ error: "Failed to fetch exam results: " + err.message }); }
});

// ================= HEAD: VIEW GRADES =================
app.get("/api/student-grades", async (req, res) => {
  try {
    const { dept_id } = req.query;
    const [rows] = await pool.query(
      "SELECT u.full_name, u.institution_id, g.course_code, g.mid, g.assignment, g.final FROM grades g JOIN users u ON g.student_id = u.institution_id WHERE u.dept_id = ?",
      [Number(dept_id)]
    );
    res.json({ grades: rows || [] });
  } catch (err) { res.status(500).json({ error: "Failed to fetch grades: " + err.message }); }
});

// ================= START SERVER =================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  startPolling();
});
















