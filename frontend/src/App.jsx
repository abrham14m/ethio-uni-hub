import React, { useState, useEffect } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  // ... (States እና ሌሎች ኮዶች እንዳሉ ይቆዩ)

  // New States for Exam Results
  const [teacherExams, setTeacherExams] = useState([]);
  const [selectedExamForResults, setSelectedExamForResults] = useState("");
  const [examResults, setExamResults] = useState([]);

  // ... (Functions እንዳሉ ይቆዩ)

  // --- NEW FUNCTIONS ---
  const fetchTeacherExams = async () => {
    try {
      const data = await apiFetch(`/api/teacher/my-exams?teacher_id=${user.institution_id}`);
      setTeacherExams(data.exams || []);
    } catch (err) { alert("ስህተት: " + err.message); }
  };

  const fetchExamResults = async (examId) => {
    try {
      const data = await apiFetch(`/api/teacher/exam-results?exam_id=${examId}`);
      setExamResults(data.results || []);
    } catch (err) { alert("ስህተት: " + err.message); }
  };

  // ... (Return እና ሌሎች UI እንዳሉ ይቆዩ)

  return (
    <div>
      {/* ... (Navbar እና ሌሎች ገጾች እንዳሉ ይቆዩ) */}
      
      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            <div className="welcome-card" onClick={() => setShowActions(!showActions)}>
              {/* ... (Welcome Card እንዳለ ይቆይ) */}
              {showActions && (
                <div>
                  {/* ... (ሌሎች ቁልፎች እንዳሉ ይቆዩ) */}
                  {user.role === "teacher" && (
                    <>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("teacherStudents"); fetchTeacherStudents(user.institution_id); }}>My Students</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("viewStudentsByBatch")}>View Students by Batch</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("addGrades")}>Add/Manage Grades</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("createExam")}>Create Exam</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("viewExamResults"); fetchTeacherExams(); }}>View Exam Results</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* ... (ሌሎች activeForm ክፍሎች እንዳሉ ይቆዩ) */}

            {/* --- NEW UI FOR TEACHER: View Students by Batch (Batch 1-7 + Semester) --- */}
            {activeForm === "viewStudentsByBatch" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>View Students by Batch</h3>
                <select onChange={(e) => { setSelectedBatchForStudents(e.target.value); fetchStudentsByBatch(e.target.value); }} className="admin-form">
                  <option value="">Select Batch</option>
                  {[...Array(7)].map((_, i) => (
                    <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                  ))}
                </select>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', marginTop: '20px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Batch</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Semester</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchStudents.map((s) => (
                      <tr key={s.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{s.institution_id}</td>
                        <td style={{ padding: '10px' }}>{s.full_name}</td>
                        <td style={{ padding: '10px' }}>{s.batch}</td>
                        <td style={{ padding: '10px' }}>{s.semester}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {/* --- NEW UI FOR TEACHER: Add/Manage Grades (Batch 1-7 + Semester) --- */}
            {activeForm === "addGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '800px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Add/Manage Grades</h3>
                <input type="text" placeholder="Course Code" value={gradeCourseCode} onChange={(e) => setGradeCourseCode(e.target.value)} className="admin-form" style={{ marginBottom: '15px' }} />
                
                <select onChange={(e) => { setSelectedBatchForStudents(e.target.value); fetchStudentsByBatch(e.target.value); }} className="admin-form" style={{ marginBottom: '15px' }}>
                  <option value="">Select Batch</option>
                  {[...Array(7)].map((_, i) => (
                    <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                  ))}
                </select>

                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Mid</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Assignment</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Final</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchStudents.map((s) => (
                      <tr key={s.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{s.institution_id}</td>
                        <td style={{ padding: '10px' }}>{s.full_name}</td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" onChange={(e) => setGradeMid(e.target.value)} style={{ width: '60px' }} /></td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" onChange={(e) => setGradeAssignment(e.target.value)} style={{ width: '60px' }} /></td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" onChange={(e) => setGradeFinal(e.target.value)} style={{ width: '60px' }} /></td>
                        <td style={{ padding: '10px' }}><button onClick={() => handleAddGrade(s.institution_id)} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>Save</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {/* --- NEW UI FOR TEACHER: View Exam Results --- */}
            {activeForm === "viewExamResults" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '800px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>View Exam Results</h3>
                <select onChange={(e) => { setSelectedExamForResults(e.target.value); fetchExamResults(e.target.value); }} className="admin-form" style={{ marginBottom: '15px' }}>
                  <option value="">Select Exam</option>
                  {teacherExams.map((exam) => (
                    <option key={exam.exam_id} value={exam.exam_id}>{exam.course_code} - {exam.batch} ({exam.semester})</option>
                  ))}
                </select>

                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Answers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examResults.map((r, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{r.student_id}</td>
                        <td style={{ padding: '10px' }}>{r.full_name}</td>
                        <td style={{ padding: '10px', fontSize: '12px', maxWidth: '400px', overflowX: 'auto' }}>
                          {Object.entries(r.answers).map(([qIndex, ans]) => (
                            <div key={qIndex}>Q{parseInt(qIndex) + 1}: {ans}</div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;