import React, { useState, useEffect } from "react";
import { apiFetch } from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState("home");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [activeForm, setActiveForm] = useState("");

  // --- States for Admin / Dean / Head ---
  const [deanName, setDeanName] = useState("");
  const [deanId, setDeanId] = useState("");
  const [deanPassword, setDeanPassword] = useState("");
  const [deanCollege, setDeanCollege] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [collegesList, setCollegesList] = useState([]);
  const [deptName, setDeptName] = useState("");
  const [headName, setHeadName] = useState("");
  const [headId, setHeadId] = useState("");
  const [headPassword, setHeadPassword] = useState("");
  const [headDept, setHeadDept] = useState("");
  const [departmentsList, setDepartmentsList] = useState([]);
  const [teacherName, setTeacherName] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [studentBatch, setStudentBatch] = useState("");
  const [studentSemester, setStudentSemester] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [creditHours, setCreditHours] = useState("");
  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [assignCourseCode, setAssignCourseCode] = useState("");
  const [assignBatch, setAssignBatch] = useState("");
  const [assignSemester, setAssignSemester] = useState("");

  // --- States for Teacher ---
  const [teacherStudents, setTeacherStudents] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);

  // --- States for News & Profile & Users ---
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [profileName, setProfileName] = useState(user?.full_name || "");
  const [profilePassword, setProfilePassword] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [gradesList, setGradesList] = useState([]);

  // --- States for Student ---
  const [studentGrades, setStudentGrades] = useState([]);
  const [examVerificationInput, setExamVerificationInput] = useState("");
  const [currentExam, setCurrentExam] = useState(null);
  const [currentExamQuestions, setCurrentExamQuestions] = useState([]);
  const [studentAnswers, setStudentAnswers] = useState({});
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiChat, setAiChat] = useState([]);
  const [studentFiles, setStudentFiles] = useState([]);
  const [examQuestions, setExamQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState({ text: "", type: "true_false", option_a: "", option_b: "", option_c: "", option_d: "", correct: "" });

  useEffect(() => {
    const savedUser = localStorage.getItem("ethio_uni_user");
    const token = localStorage.getItem("ethio_uni_token");
    if (savedUser && token) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      setProfileName(parsed.full_name || "");
      setPage("dashboard");
      fetchColleges();
      if (parsed.role === "dean" && parsed.college_id) {
        fetchDepartments(parsed.college_id);
      }
      if (parsed.role === "teacher") {
        fetchTeacherStudents(parsed.institution_id);
      }
    }
  }, []);

  // --- Fetch Functions ---
  const fetchColleges = async () => {
    try {
      const data = await apiFetch("/api/colleges");
      setCollegesList(data.colleges || []);
    } catch (err) { console.error(err); }
  };

  const fetchDepartments = async (collegeId) => {
    try {
      const data = await apiFetch(`/api/dean/departments?college_id=${collegeId}`);
      setDepartmentsList(data.departments || []);
    } catch (err) { console.error(err); }
  };

  const fetchTeacherStudents = async (teacherCode) => {
    try {
      const data = await apiFetch(`/api/teacher/students?teacher_id=${teacherCode}`);
      setTeacherStudents(data.students || []);
    } catch (err) { console.error(err); }
  };

  const fetchTeachers = async (deptId) => {
    try {
      const data = await apiFetch(`/api/teachers-list?dept_id=${deptId}`);
      setTeachersList(data.teachers || []);
    } catch (err) { console.error(err); }
  };

  const fetchCourses = async (deptId) => {
    try {
      const data = await apiFetch(`/api/courses-list?dept_id=${deptId}`);
      setCoursesList(data.courses || []);
    } catch (err) { console.error(err); }
  };

  const fetchUsers = async () => {
    try {
      const data = await apiFetch("/api/users");
      setUsersList(data.users || []);
    } catch (err) { console.error(err); }
  };

  const fetchGrades = async () => {
    try {
      const data = await apiFetch(`/api/student-grades?dept_id=${user.dept_id}`);
      setGradesList(data.grades || []);
    } catch (err) { console.error(err); }
  };

  const fetchStudentGrades = async (studentId) => {
    try {
      const data = await apiFetch(`/api/student/my-grades/${studentId}`);
      setStudentGrades(data.grades || []);
    } catch (err) { console.error(err); }
  };

  const fetchExamByVerification = async (verificationNumber) => {
    try {
      const data = await apiFetch(`/api/student/exam/${verificationNumber}`);
      setCurrentExam(data.exam);
      setCurrentExamQuestions(data.questions);
    } catch (err) { alert("ፈተና አልተገኘም: " + err.message); }
  };

  const fetchStudentFiles = async (batch, courseCode) => {
    try {
      const url = "/api/student/files?batch=" + batch + "&course_code=" + courseCode;
      const data = await apiFetch(url);
      setStudentFiles(data.files || []);
    } catch (err) { console.error(err); }
  };

  // --- Handlers ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { institution_id: id, password };
      const data = await apiFetch("/api/login", { method: "POST", body: JSON.stringify(payload) });
      if (data.token) {
        localStorage.setItem("ethio_uni_token", data.token);
        localStorage.setItem("ethio_uni_user", JSON.stringify(data.user));
        setUser(data.user);
        setProfileName(data.user.full_name || "");
        setPage("dashboard");
        fetchColleges();
        if (data.user.role === "dean" && data.user.college_id) {
          fetchDepartments(data.user.college_id);
        }
        if (data.user.role === "teacher") {
          fetchTeacherStudents(data.user.institution_id);
        }
      }
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ethio_uni_token");
    localStorage.removeItem("ethio_uni_user");
    setUser(null);
    setPage("home");
    setShowActions(false);
  };

  const handleRegisterDean = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-dean", { method: "POST", body: JSON.stringify({ dean_name: deanName, dean_id: deanId, password: deanPassword, college_name: deanCollege }) });
      alert("Dean በተሳካ ሁኔታ ተመዝግቧል!");
      setDeanName(""); setDeanId(""); setDeanPassword(""); setActiveForm("");
    } catch (err) { alert("Dean መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterCollege = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-college", { method: "POST", body: JSON.stringify({ college_name: collegeName }) });
      alert("ኮሌጅ በተሳካ ሁኔታ ተመዝግቧል!");
      setCollegeName(""); setActiveForm(""); fetchColleges();
    } catch (err) { alert("ኮሌጅ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterDepartment = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-department", { method: "POST", body: JSON.stringify({ dept_name: deptName, college_id: user.college_id }) });
      alert("ዲፓርትመንት በተሳካ ሁኔታ ተመዝግቧል!");
      setDeptName(""); setActiveForm(""); fetchDepartments(user.college_id);
    } catch (err) { alert("ዲፓርትመንት መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterHead = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-head", { method: "POST", body: JSON.stringify({ head_name: headName, head_id: headId, password: headPassword, dept_name: headDept, college_id: user.college_id }) });
      alert("Head በተሳካ ሁኔታ ተመዝግቧል!");
      setHeadName(""); setHeadId(""); setHeadPassword(""); setHeadDept(""); setActiveForm(""); fetchDepartments(user.college_id);
    } catch (err) { alert("Head መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterTeacher = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-teacher", { method: "POST", body: JSON.stringify({ teacher_name: teacherName, teacher_id: teacherId, password: teacherPassword, dept_id: user.dept_id }) });
      alert("Teacher በተሳካ ሁኔታ ተመዝግቧል!");
      setTeacherName(""); setTeacherId(""); setTeacherPassword(""); setActiveForm("");
    } catch (err) { alert("Teacher መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterStudent = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-student", { method: "POST", body: JSON.stringify({ student_name: studentName, student_id: studentId, password: studentPassword, dept_id: user.dept_id, batch: studentBatch, semester: studentSemester }) });
      alert("ተማሪ በተሳካ ሁኔታ ተመዝግቧል!");
      setStudentName(""); setStudentId(""); setStudentPassword(""); setStudentBatch(""); setStudentSemester(""); setActiveForm("");
    } catch (err) { alert("ተማሪ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterCourse = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-course", { method: "POST", body: JSON.stringify({ course_code: courseCode, course_name: courseName, credit_hours: creditHours, dept_id: user.dept_id }) });
      alert("ኮርስ በተሳካ ሁኔታ ተመዝግቧል!");
      setCourseCode(""); setCourseName(""); setCreditHours(""); setActiveForm("");
    } catch (err) { alert("ኮርስ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleAssignCourse = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/assign-course", { method: "POST", body: JSON.stringify({ teacher_id: assignTeacherId, course_code: assignCourseCode, dept_id: user.dept_id, batch: assignBatch, semester: assignSemester }) });
      alert("ኮርስ ለመምህር በተሳካ ሁኔታ ተመድቧል!");
      setAssignTeacherId(""); setAssignCourseCode(""); setAssignBatch(""); setAssignSemester(""); setActiveForm("");
    } catch (err) { alert("ኮርስ መመደብ አልተቻለም፡ " + err.message); }
  };

  const handlePostNews = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/post-news", { method: "POST", body: JSON.stringify({ title: newsTitle, content: newsContent, author: user.full_name }) });
      alert("ማስታወቂያ በተሳካ ሁኔታ ተለቋል!");
      setNewsTitle(""); setNewsContent(""); setActiveForm("");
    } catch (err) { alert("ማስታወቂያ መልቀቅ አልተቻለም፡ " + err.message); }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/update-profile", { method: "PUT", body: JSON.stringify({ full_name: profileName, password: profilePassword || undefined, user_id: user.user_id }) });
      alert("መረጃዎ በተሳካ ሁኔታ ተስተካክሏል!");
      const updatedUser = { ...user, full_name: profileName };
      localStorage.setItem("ethio_uni_user", JSON.stringify(updatedUser));
      setUser(updatedUser); setProfilePassword(""); setActiveForm("");
    } catch (err) { alert("መረጃ ማስተካከል አልተቻለም፡ " + err.message); }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("ይህን ተጠቃሚ ማጥፋት እንደሚፈልጉ እርግጠኛ ነዎት?")) return;
    try {
      await apiFetch(`/api/users/${userId}`, { method: "DELETE" });
      alert("ተጠቃሚው በተሳካ ሁኔታ ተጠፍቷል!");
      fetchUsers();
    } catch (err) { alert("ተጠቃሚ ማጥፋት አልተቻለም፡ " + err.message); }
  };

  const saveGrades = async (studentId, courseCode, mid, assign, final, semester) => {
    try {
      await apiFetch("/api/save-grades", {
        method: "POST",
        body: JSON.stringify({ student_id: studentId, course_code: courseCode, mid_score: mid, assignment_score: assign, final_score: final, semester: semester })
      });
      alert("ውጤት በተሳካ ሁኔታ ተቀምጧል!");
    } catch (err) { alert("ውጤት ማስቀመጥ አልተቻለም: " + err.message); }
  };

  const handleSubmitExam = async () => {
    if (!currentExam) return;
    let score = 0;
    currentExamQuestions.forEach((q) => {
      if (studentAnswers[q.question_id] === q.correct_answer) {
        score += 1;
      }
    });
    const finalScore = (score / currentExamQuestions.length) * 100;
    try {
      await apiFetch("/api/student/submit-exam", {
        method: "POST",
        body: JSON.stringify({ exam_id: currentExam.exam_id, student_id: user.user_id, score: finalScore })
      });
      alert(`ፈተና ተጠናቅቋል! ውጤትህ: ${finalScore.toFixed(2)}%`);
      setCurrentExam(null);
      setCurrentExamQuestions([]);
      setStudentAnswers({});
      setActiveForm("");
    } catch (err) { alert("ፈተና ማስገባት አልተቻለም: " + err.message); }
  };

  
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [synth, setSynth] = useState(null);

  // የድምጽ መቅጃ ማስተካከያ
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'am-ET';
        rec.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          setAiQuestion(transcript);
          setIsListening(false);
        };
        rec.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
        };
        setRecognition(rec);
      }
      setSynth(window.speechSynthesis);
    }
  }, []);

  const startListening = () => {
    if (recognition) {
      recognition.start();
      setIsListening(true);
    }
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
    }
  };

  const speakText = (text) => {
    if (synth) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'am-ET';
      synth.speak(utterance);
    }
  };
  const handleAskAI = async (e) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiChat([...aiChat, { role: "user", text: aiQuestion }]);
    try {
      const data = await apiFetch("/api/student/ask-ai", {
        method: "POST",
        body: JSON.stringify({ question: aiQuestion })
      });
      setAiChat((prev) => [...prev, { role: "ai", text: data.reply }]);
      setAiQuestion("");
    } catch (err) { alert("AI ምላሽ ማግኘት አልተቻለም: " + err.message); }
  };

  const handleAddQuestion = () => {
    if (!currentQuestion.text || !currentQuestion.correct) {
      alert("እባክህ የጥያቄ ጽሑፍ እና ትክክለኛ መልስ ሙላ!");
      return;
    }
    setExamQuestions([...examQuestions, { ...currentQuestion }]);
    setCurrentQuestion({ text: "", type: "true_false", option_a: "", option_b: "", option_c: "", option_d: "", correct: "" });
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      const form = e.target;
      await apiFetch("/api/create-exam", {
        method: "POST",
        body: JSON.stringify({
          course_code: form.course.value,
          verification_number: form.verification.value,
          duration_minutes: form.duration.value,
          batch: form.batch.value,
          semester: form.semester.value,
          questions: examQuestions,
          created_by: user.full_name
        })
      });
      alert("ፈተና በተሳካ ሁኔታ ተፈጥሯል!");
      setExamQuestions([]);
      setActiveForm("");
    } catch (err) { alert("ፈተና መፍጠር አልተቻለም: " + err.message); }
  };

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-logo" onClick={() => setPage("home")} style={{ cursor: 'pointer' }}>
          <img src="/injibara-logo.png.jpg" alt="INU Logo" style={{ height: '45px', marginRight: '10px' }} onError={(e) => e.target.style.display = 'none'} />
          INU Hub
        </div>
        <div className="nav-links">
          <button onClick={() => setPage("home")}>Home</button>
          <button onClick={() => setPage("about")}>About</button>
          {!user ? (
            <button className="btn-primary" onClick={() => setPage("login")}>Login</button>
          ) : (
            <>
              <button onClick={() => setPage("dashboard")}>Dashboard</button>
              <button className="btn-logout" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </nav>

      {/* Home Page */}
      {page === "home" && (
        <div className="home-page-wrapper">
          <section className="hero-section">
            <div className="hero-content">
              <h1>Welcome to Injibara University</h1>
              <p>Explore Your Creative Potentials! Your gateway to academic excellence, AI assistance, and digital campus life.</p>
              {!user && <button className="btn-hero" onClick={() => setPage("login")}>Get Started</button>}
            </div>
          </section>
          <section className="gallery-section">
            <h2 className="section-title">Campus Life & Events</h2>
            <div className="gallery-grid">
              <div className="gallery-item"><img src="/download.jpg" alt="Main Campus Gate" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=800&auto=format&fit=crop"} /><div className="gallery-caption">Main Campus Gate</div></div>
              <div className="gallery-item"><img src="/maxresdefault.jpg" alt="Campus Life" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop"} /><div className="gallery-caption">Campus Life</div></div>
              <div className="gallery-item"><img src="/photo_2.jpg" alt="Students" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=800&auto=format&fit=crop"} /><div className="gallery-caption">Students</div></div>
              <div className="gallery-item"><img src="/INU_Conference_01.png" alt="International Conference" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop"} /><div className="gallery-caption">International Conference</div></div>
            </div>
          </section>
          <section className="info-section">
            <div className="info-card"><h3>First International Conference</h3><p>AI, Cybersecurity, and Digital Economy. Join us on May 16, 2026.</p></div>
            <div className="info-card"><h3>Explore Your Potential</h3><p>Injibara University is committed to quality teaching, research, and community service.</p></div>
          </section>
        </div>
      )}

      {/* About Page */}
      {page === "about" && (
        <div className="about-page-wrapper">
          <div className="about-hero"><h1>About Injibara University</h1><p>Discover our history, our mission, and how we are integrating Artificial Intelligence to serve our community better.</p></div>
          <div className="about-grid">
            <div className="about-card"><div className="about-icon">🏫</div><h2>Injibara University (INU)</h2><p>Injibara University is a public higher education institution located in Injibara, Awi Zone, Amhara Region, Ethiopia. Established in 2015, the university is committed to providing quality education, fostering research, and serving the community.</p></div>
            <div className="about-card"><div className="about-icon">🤖</div><h2>AI-Powered Chatbot</h2><p>Our AI Chatbot is designed to assist students, staff, and visitors with instant answers. It also integrates with Telegram, allowing you to check your grades and access campus services directly from your phone.</p></div>
            <div className="about-card"><div className="about-icon">🎯</div><h2>Our Mission</h2><p>To produce competent, ethical, and innovative graduates through quality education, problem-solving research, and community service.</p></div>
            <div className="about-card"><div className="about-icon">👁️</div><h2>Our Vision</h2><p>To be a leading and competitive university in teaching, research, and community engagement in Ethiopia and across Africa.</p></div>
          </div>
        </div>
      )}

      {/* Login Page */}
      {page === "login" && (
        <div className="login-container-dark">
          <div className="login-card-dark">
            <div className="login-glow-circle">
              <img src="/injibara-logo.png.jpg" alt="INU Logo" onError={(e) => e.target.style.display = 'none'} style={{ mixBlendMode: 'screen' }} />
              <h3 className="welcome-text">WELCOME</h3><p className="sub-welcome-text">እንጅባራ ዩኒቨርሲቲ</p>
            </div>
            <form onSubmit={handleLogin} className="dark-form">
              {error && <div className="error-text-dark">{error}</div>}
              <div className="form-group-dark"><label>Student ID / Staff Code</label><input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. STU001" required /></div>
              <div className="form-group-dark">
                <label>Password</label>
                <div className="password-input-wrapper">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "👁️" : "🙈"}</button>
                </div>
              </div>
              <button type="submit" className="btn-submit-dark" disabled={loading}>{loading ? "Signing in..." : "Sign In"}</button>
            </form>
          </div>
        </div>
      )}

      {/* Dashboard */}
      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            <div className="welcome-card" onClick={() => setShowActions(!showActions)} style={{ cursor: 'pointer', transition: 'all 0.3s ease', background: 'rgba(6, 21, 46, 0.9)', border: '1px solid #38bdf8', boxShadow: '0 0 30px rgba(56, 189, 248, 0.2)', borderRadius: '20px', padding: '40px', textAlign: 'center', maxWidth: '800px', margin: '0 auto' }}>
              <h1 style={{ color: '#facc15', fontSize: '32px', marginBottom: '16px' }}>እንኳን ደህና መጡ {user.full_name || "ተጠቃሚ"}</h1>
              <h2 style={{ color: '#38bdf8', fontSize: '20px', fontWeight: 'normal', marginBottom: showActions ? '30px' : '0' }}>ሚናዎ፡ {user.role ? user.role.toUpperCase() : "STUDENT"}</h2>
              {!showActions && <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '20px' }}>(ተግባራትን ለማየት እዚህ ይጫኑ)</p>}
              
              {showActions && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'center' }}>
                  {user.role === "admin" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerDean")}>Register Dean</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerCollege")}>Register College</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Add News</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("manageUsers"); fetchUsers(); }}>Manage Users</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("uploadFiles")}>Upload Files</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("onlineExam")}>Online Exam</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {user.role === "dean" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerDepartment")}>Register Department</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerHead")}>Register Head</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("viewDepartments")}>My Departments</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Post News</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {user.role === "head" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerTeacher")}>Register Teacher</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerStudent")}>Register Student</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerCourse")}>Register Course</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("assignCourse"); fetchTeachers(user.dept_id); fetchCourses(user.dept_id); }}>Assign Course</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("viewGrades"); fetchGrades(); }}>View Grades</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("manageTeachers"); fetchUsers(); }}>Manage Teachers</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Post News</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {user.role === "teacher" && (
                    <>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("teacherStudents"); fetchTeacherStudents(user.institution_id); }}>My Students</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("manageGrades"); fetchTeacherStudents(user.institution_id); }}>Manage Grades</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("uploadFiles")}>Upload Files</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("onlineExam")}>Online Exam</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {(user.role === "student" || !user.role) && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("aiChat")}>AI ረዳት</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("studentExam")}>Online Exam</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("studentGrades"); fetchStudentGrades(user.user_id); }}>Score / Grade</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("studentFiles"); fetchStudentFiles(user.batch, ""); }}>Files</button>
                      <button className="dash-action-btn" onClick={() => window.open("https://t.me/ethio_uni_hub_1483_bot", "_blank")}>Telegram Link</button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* --- Forms Section --- */}

            {activeForm === "registerDean" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Dean</h3>
                <form onSubmit={handleRegisterDean} className="admin-form">
                  <input type="text" placeholder="Dean Full Name" value={deanName} onChange={(e) => setDeanName(e.target.value)} required />
                  <input type="text" placeholder="Dean ID (e.g. DEAN001)" value={deanId} onChange={(e) => setDeanId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={deanPassword} onChange={(e) => setDeanPassword(e.target.value)} required />
                  <select value={deanCollege} onChange={(e) => setDeanCollege(e.target.value)}>
                    <option value="">Select College</option>
                    {collegesList.map((c) => <option key={c.college_id} value={c.college_name}>{c.college_name}</option>)}
                  </select>
                  <button type="submit" className="btn-admin">Register Dean</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "registerCollege" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New College</h3>
                <form onSubmit={handleRegisterCollege} className="admin-form">
                  <input type="text" placeholder="College Name" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} required />
                  <button type="submit" className="btn-admin">Register College</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "manageUsers" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Manage Users</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px', textAlign: 'left' }}>ID</th><th style={{ padding: '10px', textAlign: 'left' }}>Name</th><th style={{ padding: '10px', textAlign: 'left' }}>Role</th><th style={{ padding: '10px', textAlign: 'left' }}>Action</th></tr></thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{u.institution_id}</td><td style={{ padding: '10px' }}>{u.full_name}</td><td style={{ padding: '10px' }}>{u.role}</td>
                        <td style={{ padding: '10px' }}><button onClick={() => handleDeleteUser(u.user_id)} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "registerDepartment" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Department</h3>
                <form onSubmit={handleRegisterDepartment} className="admin-form">
                  <input type="text" placeholder="Department Name" value={deptName} onChange={(e) => setDeptName(e.target.value)} required />
                  <button type="submit" className="btn-admin">Register Department</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "registerHead" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Head</h3>
                <form onSubmit={handleRegisterHead} className="admin-form">
                  <input type="text" placeholder="Head Full Name" value={headName} onChange={(e) => setHeadName(e.target.value)} required />
                  <input type="text" placeholder="Head ID (e.g. HEAD001)" value={headId} onChange={(e) => setHeadId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={headPassword} onChange={(e) => setHeadPassword(e.target.value)} required />
                  <select value={headDept} onChange={(e) => setHeadDept(e.target.value)} required>
                    <option value="">Select Department</option>
                    {departmentsList.map((d) => <option key={d.dept_id} value={d.dept_name}>{d.dept_name}</option>)}
                  </select>
                  <button type="submit" className="btn-admin">Register Head</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "viewDepartments" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>My Departments</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px', textAlign: 'left' }}>Department Name</th></tr></thead>
                  <tbody>{departmentsList.map((d) => <tr key={d.dept_id} style={{ borderBottom: '1px solid #1e3a5f' }}><td style={{ padding: '10px' }}>{d.dept_name}</td></tr>)}</tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "registerTeacher" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Teacher</h3>
                <form onSubmit={handleRegisterTeacher} className="admin-form">
                  <input type="text" placeholder="Teacher Full Name" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} required />
                  <input type="text" placeholder="Teacher ID (e.g. TCH001)" value={teacherId} onChange={(e) => setTeacherId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={teacherPassword} onChange={(e) => setTeacherPassword(e.target.value)} required />
                  <button type="submit" className="btn-admin">Register Teacher</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "registerStudent" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Student</h3>
                <form onSubmit={handleRegisterStudent} className="admin-form">
                  <input type="text" placeholder="Student Full Name" value={studentName} onChange={(e) => setStudentName(e.target.value)} required />
                  <input type="text" placeholder="Student ID (e.g. STU001)" value={studentId} onChange={(e) => setStudentId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={studentPassword} onChange={(e) => setStudentPassword(e.target.value)} required />
                  <select value={studentBatch} onChange={(e) => setStudentBatch(e.target.value)} required>
                    <option value="">Select Batch</option>
                    <option value="Batch 1">Batch 1</option><option value="Batch 2">Batch 2</option><option value="Batch 3">Batch 3</option><option value="Batch 4">Batch 4</option><option value="Batch 5">Batch 5</option><option value="Batch 6">Batch 6</option><option value="Batch 7">Batch 7</option>
                  </select>
                  <select value={studentSemester} onChange={(e) => setStudentSemester(e.target.value)} required>
                    <option value="">Select Semester</option><option value="1">1ኛ ሰሚስተር</option><option value="2">2ኛ ሰሚስተር</option>
                  </select>
                  <button type="submit" className="btn-admin">Register Student</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "registerCourse" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Course</h3>
                <form onSubmit={handleRegisterCourse} className="admin-form">
                  <input type="text" placeholder="Course Code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} required />
                  <input type="text" placeholder="Course Name" value={courseName} onChange={(e) => setCourseName(e.target.value)} required />
                  <input type="number" placeholder="Credit Hours" value={creditHours} onChange={(e) => setCreditHours(e.target.value)} required />
                  <button type="submit" className="btn-admin">Register Course</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "assignCourse" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Assign Course to Teacher</h3>
                <form onSubmit={handleAssignCourse} className="admin-form">
                  <select value={assignTeacherId} onChange={(e) => setAssignTeacherId(e.target.value)} required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Teacher --</option>
                    {teachersList.map((t) => <option key={t.user_id} value={t.institution_id}>{t.full_name} ({t.institution_id})</option>)}
                  </select>
                  <select value={assignCourseCode} onChange={(e) => setAssignCourseCode(e.target.value)} required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Course --</option>
                    {coursesList.map((c) => <option key={c.course_id} value={c.course_code}>{c.course_code} - {c.course_name}</option>)}
                  </select>
                  <select value={assignBatch} onChange={(e) => setAssignBatch(e.target.value)} required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Batch --</option>
                    <option value="Batch 1">Batch 1</option><option value="Batch 2">Batch 2</option><option value="Batch 3">Batch 3</option><option value="Batch 4">Batch 4</option><option value="Batch 5">Batch 5</option><option value="Batch 6">Batch 6</option><option value="Batch 7">Batch 7</option>
                  </select>
                  <select value={assignSemester} onChange={(e) => setAssignSemester(e.target.value)} required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Semester --</option><option value="1">1ኛ ሰሚስተር</option><option value="2">2ኛ ሰሚስተር</option>
                  </select>
                  <button type="submit" className="btn-admin">Assign Course</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "viewGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>View Student Grades</h3>
                <button type="button" className="btn-admin" onClick={fetchGrades}>Load Grades</button>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', marginTop: '20px' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px', textAlign: 'left' }}>Student Name</th><th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th><th style={{ padding: '10px', textAlign: 'left' }}>Score</th><th style={{ padding: '10px', textAlign: 'left' }}>Grade</th></tr></thead>
                  <tbody>{gradesList.map((g, i) => (<tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}><td style={{ padding: '10px' }}>{g.full_name}</td><td style={{ padding: '10px' }}>{g.institution_id}</td><td style={{ padding: '10px' }}>{g.score}</td><td style={{ padding: '10px' }}>{g.grade}</td></tr>))}</tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "manageTeachers" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Manage Teachers</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px', textAlign: 'left' }}>ID</th><th style={{ padding: '10px', textAlign: 'left' }}>Name</th><th style={{ padding: '10px', textAlign: 'left' }}>Role</th></tr></thead>
                  <tbody>{usersList.filter(u => u.role === "teacher").map((u) => (<tr key={u.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}><td style={{ padding: '10px' }}>{u.institution_id}</td><td style={{ padding: '10px' }}>{u.full_name}</td><td style={{ padding: '10px' }}>{u.role}</td></tr>))}</tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "teacherStudents" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>My Students</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px', textAlign: 'left' }}>Student Name</th><th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th><th style={{ padding: '10px', textAlign: 'left' }}>Batch</th><th style={{ padding: '10px', textAlign: 'left' }}>Course</th></tr></thead>
                  <tbody>{teacherStudents.map((s) => (<tr key={s.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}><td style={{ padding: '10px' }}>{s.full_name}</td><td style={{ padding: '10px' }}>{s.institution_id}</td><td style={{ padding: '10px' }}>{s.batch || '-'}</td><td style={{ padding: '10px' }}>{s.course_code || '-'}</td></tr>))}</tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "manageGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '900px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Manage Student Grades</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px' }}>Student Name</th><th style={{ padding: '10px' }}>Student ID</th><th style={{ padding: '10px' }}>Mid</th><th style={{ padding: '10px' }}>Assignment</th><th style={{ padding: '10px' }}>Final</th><th style={{ padding: '10px' }}>Action</th></tr></thead>
                  <tbody>
                    {teacherStudents.map((s) => (
                      <tr key={s.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{s.full_name}</td><td style={{ padding: '10px' }}>{s.institution_id}</td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" id={`mid-${s.user_id}`} style={{ width: '60px', padding: '5px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} /></td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" id={`assign-${s.user_id}`} style={{ width: '60px', padding: '5px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} /></td>
                        <td style={{ padding: '10px' }}><input type="number" placeholder="0" id={`final-${s.user_id}`} style={{ width: '60px', padding: '5px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} /></td>
                        <td style={{ padding: '10px' }}>
                          <button className="btn-admin" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => {
                            const mid = document.getElementById(`mid-${s.user_id}`).value;
                            const assign = document.getElementById(`assign-${s.user_id}`).value;
                            const final = document.getElementById(`final-${s.user_id}`).value;
                            if (!mid || !assign || !final) { alert("እባክህ ሁሉንም ሙላ!"); return; }
                            saveGrades(s.user_id, s.course_code || "comp01", mid, assign, final, "1");
                          }}>Save</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "uploadFiles" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Upload File</h3>
                <form onSubmit={(e) => { e.preventDefault(); alert('ፋይል በተሳካ ሁኔታ ተጭኗል!'); setActiveForm(""); }} className="admin-form">
                  <select required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Course --</option><option value="comp01">comp01 - C++</option>
                  </select>
                  <select required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Batch --</option><option value="Batch 1">Batch 1</option><option value="Batch 2">Batch 2</option>
                  </select>
                  <input type="file" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                  <button type="submit" className="btn-admin">Upload</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "onlineExam" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Create Online Exam</h3>
                <form onSubmit={handleCreateExam} className="admin-form">
                  <select name="course" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Course --</option><option value="comp01">comp01 - C++</option>
                  </select>
                  <input type="text" name="verification" placeholder="Verification Number" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                  <input type="number" name="duration" placeholder="Duration (Minutes)" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                  <select name="batch" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Batch --</option><option value="Batch 1">Batch 1</option><option value="Batch 2">Batch 2</option>
                  </select>
                  <select name="semester" required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                    <option value="">-- Select Semester --</option><option value="1">1ኛ ሰሚስተር</option><option value="2">2ኛ ሰሚስተር</option>
                  </select>
                  <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #1e3a5f', borderRadius: '8px' }}>
                    <h4 style={{ color: '#38bdf8' }}>Add Question</h4>
                    <select value={currentQuestion.type} onChange={(e) => setCurrentQuestion({ ...currentQuestion, type: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }}>
                      <option value="true_false">True / False</option><option value="choice">Multiple Choice</option><option value="blank">Fill in the Blank</option>
                    </select>
                    <input type="text" placeholder="Question Text" value={currentQuestion.text} onChange={(e) => setCurrentQuestion({ ...currentQuestion, text: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                    {currentQuestion.type === 'choice' && (
                      <>
                        <input type="text" placeholder="Option A" value={currentQuestion.option_a} onChange={(e) => setCurrentQuestion({ ...currentQuestion, option_a: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                        <input type="text" placeholder="Option B" value={currentQuestion.option_b} onChange={(e) => setCurrentQuestion({ ...currentQuestion, option_b: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                        <input type="text" placeholder="Option C" value={currentQuestion.option_c} onChange={(e) => setCurrentQuestion({ ...currentQuestion, option_c: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                        <input type="text" placeholder="Option D" value={currentQuestion.option_d} onChange={(e) => setCurrentQuestion({ ...currentQuestion, option_d: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                      </>
                    )}
                    <input type="text" placeholder="Correct Answer" value={currentQuestion.correct} onChange={(e) => setCurrentQuestion({ ...currentQuestion, correct: e.target.value })} style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                    <button type="button" className="btn-admin" onClick={handleAddQuestion}>Add Question</button>
                  </div>
                  {examQuestions.length > 0 && (
                    <div style={{ marginTop: '20px' }}>
                      <h4 style={{ color: '#38bdf8' }}>Questions ({examQuestions.length})</h4>
                      {examQuestions.map((q, i) => (
                        <div key={i} style={{ padding: '10px', marginBottom: '10px', background: 'rgba(11, 31, 58, 0.8)', borderRadius: '5px' }}>
                          <p>{i + 1}. {q.question_text} ({q.question_type})</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <button type="submit" className="btn-admin">Create Exam</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "postNews" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Post an Announcement</h3>
                <form onSubmit={handlePostNews} className="admin-form">
                  <input type="text" placeholder="News Title" value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} required />
                  <textarea placeholder="News Content" value={newsContent} onChange={(e) => setNewsContent(e.target.value)} required rows="4"></textarea>
                  <button type="submit" className="btn-admin">Post News</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "editProfile" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Edit Your Profile</h3>
                <form onSubmit={handleUpdateProfile} className="admin-form">
                  <input type="text" placeholder="Full Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
                  <input type="password" placeholder="New Password (leave blank to keep)" value={profilePassword} onChange={(e) => setProfilePassword(e.target.value)} />
                  <button type="submit" className="btn-admin">Update Profile</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {/* AI Chat Form */}
            {activeForm === "aiChat" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '600px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>AI ረዳት</h3>
                <div style={{ maxHeight: '300px', overflowY: 'auto', padding: '10px', background: 'rgba(11, 31, 58, 0.8)', borderRadius: '8px', marginBottom: '15px' }}>
                  {aiChat.length === 0 ? (
                    <p style={{ color: '#94a3b8' }}>ጥያቄህን ጻፍ...</p>
                  ) : (
                    aiChat.map((msg, i) => (
                      <div key={i} style={{ marginBottom: '10px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                        <span style={{ display: 'inline-block', padding: '8px 12px', borderRadius: '10px', background: msg.role === 'user' ? '#0284c7' : '#1e3a5f', color: '#fff', maxWidth: '80%' }}>{msg.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleAskAI} className="admin-form">
                  <input type="text" placeholder="ጥያቄህን ጻፍ..." value={aiQuestion} onChange={(e) => setAiQuestion(e.target.value)} required />
                  <button type="submit" className="btn-admin">ላክ</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>ዝጋ</button>
                </form>
              </div>
            )}

            {/* Student Online Exam Form */}
            {activeForm === "studentExam" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Online Exam</h3>
                {!currentExam ? (
                  <form onSubmit={(e) => { e.preventDefault(); fetchExamByVerification(examVerificationInput); }} className="admin-form">
                    <input type="text" placeholder="Verification Number" value={examVerificationInput} onChange={(e) => setExamVerificationInput(e.target.value)} required />
                    <button type="submit" className="btn-admin">ፈተና ክፈት</button>
                    <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                  </form>
                ) : (
                  <div>
                    <p style={{ color: '#94a3b8' }}>Course: {currentExam.course_code} | Duration: {currentExam.duration_minutes} min</p>
                    {currentExamQuestions.map((q, i) => (
                      <div key={q.question_id} style={{ marginBottom: '15px', padding: '15px', background: 'rgba(11, 31, 58, 0.8)', borderRadius: '8px' }}>
                        <p style={{ color: '#fff', marginBottom: '10px' }}>{i + 1}. {q.question_text}</p>
                        {q.question_type === 'choice' ? (
                          <div>
                            {['option_a', 'option_b', 'option_c', 'option_d'].map((opt) => q[opt] && (
                              <label key={opt} style={{ display: 'block', color: '#94a3b8', marginBottom: '5px' }}>
                                <input type="radio" name={`q-${q.question_id}`} value={q[opt]} onChange={(e) => setStudentAnswers({ ...studentAnswers, [q.question_id]: e.target.value })} /> {q[opt]}
                              </label>
                            ))}
                          </div>
                        ) : (
                          <input type="text" placeholder="መልስህ" value={studentAnswers[q.question_id] || ""} onChange={(e) => setStudentAnswers({ ...studentAnswers, [q.question_id]: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff' }} />
                        )}
                      </div>
                    ))}
                    <button className="btn-admin" onClick={handleSubmitExam}>ፈተና አስገባ</button>
                    <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => { setCurrentExam(null); setCurrentExamQuestions([]); setActiveForm(""); }}>ዝጋ</button>
                  </div>
                )}
              </div>
            )}

            {/* Student Grades Form */}
            {activeForm === "studentGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>የእኔ ውጤቶች</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px' }}>Course</th><th style={{ padding: '10px' }}>Mid</th><th style={{ padding: '10px' }}>Assignment</th><th style={{ padding: '10px' }}>Final</th><th style={{ padding: '10px' }}>Total</th></tr></thead>
                  <tbody>
                    {studentGrades.map((g, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{g.course_code}</td>
                        <td style={{ padding: '10px' }}>{g.mid_score}</td>
                        <td style={{ padding: '10px' }}>{g.assignment_score}</td>
                        <td style={{ padding: '10px' }}>{g.final_score}</td>
                        <td style={{ padding: '10px' }}>{Number(g.mid_score) + Number(g.assignment_score) + Number(g.final_score)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {/* Student Files Form */}
            {activeForm === "studentFiles" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>የተጫኑ ፋይሎች</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead><tr style={{ borderBottom: '1px solid #38bdf8' }}><th style={{ padding: '10px' }}>File Name</th><th style={{ padding: '10px' }}>Type</th><th style={{ padding: '10px' }}>Course</th><th style={{ padding: '10px' }}>Action</th></tr></thead>
                  <tbody>
                    {studentFiles.map((f, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{f.file_name}</td>
                        <td style={{ padding: '10px' }}>{f.file_type}</td>
                        <td style={{ padding: '10px' }}>{f.course_code}</td>
                        <td style={{ padding: '10px' }}><a href={f.file_path} target="_blank" rel="noreferrer" style={{ color: '#38bdf8' }}>Download</a></td>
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


