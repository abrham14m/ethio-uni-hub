require("dotenv").config();
const pool = require("./db");

async function addTestNews() {
  try {
    await pool.query(
      "INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)",
      ["የፈተና መርሃ ግብር ማስታወቂያ", "የ2018 ዓ.ም የመጀመሪያ ሴሚስተር የመጨረሻ ፈተና መርሃ ግብር ተለቋል። ተማሪዎች በወቅቱ እንዲገኙ ይጠየቃል።", "admin"]
    );
    await pool.query(
      "INSERT INTO news (title, content, created_by_code) VALUES (?, ?, ?)",
      ["የAI ስልጠና መርሃ ግብር", "ለመምህራን እና ለሰራተኞች ስለ ሰው ሰራሽ አስተዋይ (AI) አጠቃቀም ስልጠና በቅርቡ ይሰጣል።", "admin"]
    );
    console.log("✅ Test news added successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error adding news:", err);
    process.exit(1);
  }
}

addTestNews();