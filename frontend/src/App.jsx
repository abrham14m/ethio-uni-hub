import React, { useState, useEffect } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  // ... (States እና ሌሎች ኮዶች እንዳሉ ይቆዩ)

  // New States for Grades & Batches
  const [batchStudents, setBatchStudents] = useState([]);
  const [selectedBatchForStudents, setSelectedBatchForStudents] = useState("");
  const [selectedSemesterForStudents, setSelectedSemesterForStudents] = useState(""); // ✅ አዲስ የተጨመረ
  const [studentGradesList, setStudentGradesList] = useState([]);
  const [gradeCourseCode, setGradeCourseCode] = useState("");
  const [gradeMid, setGradeMid] = useState("");
  const [gradeAssignment, setGradeAssignment] = useState("");
  const [gradeFinal, setGradeFinal] = useState("");

  // ... (Functions እንዳሉ ይቆዩ)

  const fetchStudentsByBatch = async (batch, semester) => {
    try {
      // ✅ ሴሚስተርም አብሮ ይላካል
      const data = await apiFetch(`/api/teacher/students-by-batch?batch=${batch}&semester=${semester}`);
      setBatchStudents(data.students || []);
    } catch (err) { alert("ስህተት: " + err.message); }
  };

  // ... (Return እና ሌሎች UI እንዳሉ ይቆዩ)

  return (
    <div>
      {/* ... (Navbar እና ሌሎች ገጾች እንዳሉ ይቆዩ) */}
      
      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          {/* ... */}
          <div className="dashboard-content">
            {/* ... */}
            {showActions && (
                <div>
                  {/* ... (ሌሎች ቁልፎች እንዳሉ ይቆዩ) */}
                  {user.role === "teacher" && (
                    <>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("teacherStudents"); fetchTeacherStudents(user.institution_id); }}>My Students</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("viewStudentsByBatch")}>View Students by Batch</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("addGrades")}>Add/Manage Grades</button>
                      {/* ... */}
                    </>
                  )}
                  {/* ... */}
                </div>
              )}

            {/* --- UPDATED UI: View Students by Batch (Batch + Semester) --- */}
            {activeForm === "viewStudentsByBatch" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>View Students by Batch</h3>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                  <select onChange={(e) => setSelectedBatchForStudents(e.target.value)} className="admin-form">
                    <option value="">Select Batch</option>
                    {[...Array(7)].map((_, i) => (
                      <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                    ))}
                  </select>
                  <select onChange={(e) => setSelectedSemesterForStudents(e.target.value)} className="admin-form">
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                  <button 
                    onClick={() => fetchStudentsByBatch(selectedBatchForStudents, selectedSemesterForStudents)} 
                    className="btn-admin" 
                    style={{ padding: '10px 20px' }}
                  >
                    Filter
                  </button>
                </div>
                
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

            {/* --- UPDATED UI: Add/Manage Grades (Batch + Semester) --- */}
            {activeForm === "addGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '800px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Add/Manage Grades</h3>
                <input type="text" placeholder="Course Code" value={gradeCourseCode} onChange={(e) => setGradeCourseCode(e.target.value)} className="admin-form" style={{ marginBottom: '15px' }} />
                
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                  <select onChange={(e) => setSelectedBatchForStudents(e.target.value)} className="admin-form">
                    <option value="">Select Batch</option>
                    {[...Array(7)].map((_, i) => (
                      <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                    ))}
                  </select>
                  <select onChange={(e) => setSelectedSemesterForStudents(e.target.value)} className="admin-form">
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                  <button 
                    onClick={() => fetchStudentsByBatch(selectedBatchForStudents, selectedSemesterForStudents)} 
                    className="btn-admin" 
                    style={{ padding: '10px 20px' }}
                  >
                    Filter
                  </button>
                </div>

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

            {/* ... (ሌሎች activeForm ክፍሎች እንዳሉ ይቆዩ) */}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;