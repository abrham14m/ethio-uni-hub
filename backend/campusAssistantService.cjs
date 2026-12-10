const INU_WEBSITE = "https://www.inu.edu.et";

async function callGemini(promptText, context) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return "Gemini API key is missing.";

  const promptBody = `You are the AI assistant for Injibara University (INU). Answer accurately based on: ${context}\n\nQuestion: ${promptText}`;
  
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: promptBody }] }] })
    });
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
  } catch (err) {
    return "AI service unavailable.";
  }
}

async function answerCampusQuery({ pool, prompt, student }) {
  let context = "Injibara University is in Ethiopia. ";
  if (student) context += `Student: ${student.full_name}, ID: ${student.institution_student_id}. `;
  
  if (pool) {
    try {
      const [news] = await pool.query("SELECT title, content FROM news ORDER BY news_id DESC LIMIT 3");
      if (news.length > 0) context += "Latest News: " + news.map(n => `${n.title}: ${n.content}`).join(" | ");
    } catch {}
  }

  return await callGemini(prompt, context);
}

module.exports = { answerCampusQuery };
