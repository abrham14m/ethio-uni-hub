require("dotenv").config();
const pool = require("./db");

async function checkDb() {
  try {
    // 1. ሰንጠረዡ መኖሩን ማረጋገጥ (ከሌለ መፍጠር)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS news (
        news_id INT AUTO_INCREMENT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_by_code VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Table 'news' exists or was created.");

    // 2. የ 'title' አምድ ረጅም ጽሑፍ መያዝ መቻሉን ማረጋገጥ
    await pool.query("ALTER TABLE news MODIFY title TEXT");
    console.log("✅ Column 'title' is now TEXT.");

    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
}

checkDb();