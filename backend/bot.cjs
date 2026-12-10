const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API_BASE = "https://ethio-uni-hub.onrender.com/api";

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

  if (!sessions.has(chatId)) sessions.set(chatId, { step: "idle", token: null });

  if (text === "/start") {
    await tgApi("sendMessage", { chat_id: chatId, text: "Welcome to INU Bot! Send me any message to ask the AI." });
    return;
  }

  await tgApi("sendChatAction", { chat_id: chatId, action: "typing" });
  
  try {
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await res.json();
    await tgApi("sendMessage", { chat_id: chatId, text: data.reply || "Sorry, no response." });
  } catch (err) {
    await tgApi("sendMessage", { chat_id: chatId, text: "Error connecting to server." });
  }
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
