require("dotenv").config();
const pool = require("./db");

async function fixDb() {
  try {
    // 1. አሮጌውን ሰንጠረዥ ማጥፋት
    await pool.query("DROP TABLE IF EXISTS exams");
    
    // 2. አዲሱን ሰንጠረዥ መፍጠር
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exams (
        exam_id INT AUTO_INCREMENT PRIMARY KEY,
        course_code VARCHAR(50) NOT NULL,
        verification_code VARCHAR(20) NOT NULL,
        teacher_id VARCHAR(50) NOT NULL,
        batch VARCHAR(50) NOT NULL,
        duration INT NOT NULL,
        questions JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Exams table recreated successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
}

fixDb();