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

// ================= START SERVER =================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  startPolling();
});






