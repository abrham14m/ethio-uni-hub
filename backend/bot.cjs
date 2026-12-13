const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API_BASE = "https://ethio-uni-backend.onrender.com/api";

const sessions = new Map();

async function tgApi(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {})
  });
  return res.json();
}

async function handleUpdate(update) {
  const msg = update.message;
  if (!msg || !msg.chat || !msg.text) return;
  const chatId = msg.chat.id;
  const text = msg.text.trim();

  if (!sessions.has(chatId)) sessions.set(chatId, { step: "idle" });

  if (text === "/start") {
    await tgApi("sendMessage", { chat_id: chatId, text: "Welcome to INU Bot! Please enter your Student ID to check your grades." });
    sessions.get(chatId).step = "awaiting_id";
    return;
  }

  if (sessions.get(chatId).step === "awaiting_id") {
    await tgApi("sendChatAction", { chat_id: chatId, action: "typing" });
    try {
      const res = await fetch(`${API_BASE}/telegram/student-info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: text })
      });
      const data = await res.json();
      
      if (data.success) {
        let reply = `ሰላም ${data.student.full_name}!\n\n`;
        reply += `📚 **ውጤትህ**\n`;
        if (data.grades.length > 0) {
          data.grades.forEach(g => {
            reply += `- ${g.course_code}: Mid: ${g.mid}, Assignment: ${g.assignment}, Final: ${g.final}\n`;
          });
        } else {
          reply += "ምንም ውጤት አልተመዘገበም።";
        }
        await tgApi("sendMessage", { chat_id: chatId, text: reply });
        sessions.get(chatId).step = "idle";
      } else {
        await tgApi("sendMessage", { chat_id: chatId, text: "የተማሪ መታወቂያ አልተገኘም። እባክህ በትክክል አስገባ።" });
      }
    } catch (err) {
      await tgApi("sendMessage", { chat_id: chatId, text: "ስህተት ተፈጥሯል። እባክህ በኋላ ሞክር።" });
    }
    return;
  }

  await tgApi("sendMessage", { chat_id: chatId, text: "እባክህ /start በማለት ጀምር።" });
}

async function startPolling() {
  let offset = 0;
  while (true) {
    try {
      const data = await tgApi("getUpdates", { offset, timeout: 25 });
      if (data.ok && data.result) {
        for (const upd of data.result) {
          offset = upd.update_id + 1;
          await handleUpdate(upd);
        }
      }
    } catch (err) {
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

module.exports = { startPolling };