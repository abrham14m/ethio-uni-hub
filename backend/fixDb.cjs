require("dotenv").config();
const pool = require("./db");

async function fixTable() {
  try {
    // Alter the title column to be TEXT instead of VARCHAR
    await pool.query("ALTER TABLE news MODIFY title TEXT");
    console.log("✅ Database updated: 'title' column can now hold long text!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error updating database:", err);
    process.exit(1);
  }
}

fixTable();