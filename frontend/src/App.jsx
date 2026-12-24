import React, { useState, useEffect, useRef } from "react";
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
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [activeForm, setActiveForm] = useState("");

  // AI Chat
  const [aiChat, setAiChat] = useState([]);
  const [aiQuestion, setAiQuestion] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const recognitionRef = useRef(null);

  // Forms State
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
  const [studentYear, setStudentYear] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [creditHours, setCreditHours] = useState("");
  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [assignCourseCode, setAssignCourseCode] = useState("");
  const [assignBatch, setAssignBatch] = useState("");
  const [assignSemester, setAssignSemester] = useState("");
  const [headTeachers, setHeadTeachers] = useState([]);
  const [headCourses, setHeadCourses] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [teacherCourses, setTeacherCourses] = useState([]);
  const [gradesList, setGradesList] = useState([]);
  const [teacherStudents, setTeacherStudents] = useState([]);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [profileName, setProfileName] = useState(user?.full_name || "");
  const [profilePassword, setProfilePassword] = useState("");
  const [usersList, setUsersList] = useState([]);

  // Exam State
  const [examCode, setExamCode] = useState("");
  const [examCourse, setExamCourse] = useState("");
  const [examBatch, setExamBatch] = useState("");
  const [examSemester, setExamSemester] = useState("");
  const [examDuration, setExamDuration] = useState(30);
  const [examQuestionsText, setExamQuestionsText] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyCourse, setVerifyCourse] = useState("");
  const [activeExam, setActiveExam] = useState(null);
  const [studentAnswers, setStudentAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);

  // Grades & Batches
  const [batchStudents, setBatchStudents] = useState([]);
  const [selectedBatchForStudents, setSelectedBatchForStudents] = useState("");
  const [selectedSemesterForStudents, setSelectedSemesterForStudents] = useState("");
  const [studentGradesList, setStudentGradesList] = useState([]);
  const [gradeCourseCode, setGradeCourseCode] = useState("");
  const [gradeMid, setGradeMid] = useState("");
  const [gradeAssignment, setGradeAssignment] = useState("");
  const [gradeFinal, setGradeFinal] = useState("");
  const [gradeInputs, setGradeInputs] = useState({});

  // Exam Results
  const [teacherExams, setTeacherExams] = useState([]);
  const [selectedExamForResults, setSelectedExamForResults] = useState("");
  const [examResults, setExamResults] = useState([]);

  useEffect(() => {
    const savedUser = localStorage.getItem("ethio_uni_user");
    const token = localStorage.getItem("ethio_uni_token");
    if (savedUser && token) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      setProfileName(parsed.full_name || "");
      setPage("dashboard");
      fetchColleges();
      fetchCoursesList();
      fetchChatHistory(parsed.user_id);
      if (parsed.role === "dean" && parsed.college_id) fetchDepartments(parsed.college_id);
      if (parsed.role === "teacher") { fetchTeacherStudents(parsed.institution_id); fetchTeacherCourses(parsed.institution_id); }
    }
  }, []);

  // Timer & Tab Switch
  useEffect(() => {
    let timer;
    if (activeForm === "takeExam" && timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else if (timeLeft === 0 && activeForm === "takeExam") {
      handleSubmitExam();
    }

    const handleVisibilityChange = () => {
      if (document.hidden && activeForm === "takeExam") {
        setTabSwitchCount(prev => {
          const newCount = prev + 1;
          if (newCount >= 3) {
            alert("ከፈተና ገጹ 3 ጊዜ ወጥተዋል! ፈተናው በራስ-ሰር ይዘጋል።");
            handleSubmitExam();
            return 3;
          } else {
            alert(`ማስጠንቀቂያ: ከፈተና ገጹ ወጥተዋል! (${newCount}/3)`);
            return newCount;
          }
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [timeLeft, activeForm]);

  // --- Functions ---
  const fetchColleges = async () => {
    try {
      const data = await apiFetch("/api/colleges");
      const validColleges = (data.colleges || []).filter(c => c.college_name && String(c.college_name).trim() !== "");
      setCollegesList(validColleges);
      if (validColleges.length > 0) {
        setDeanCollege(validColleges[0].college_name);
      }
    } catch (err) { console.error(err); }
  };

    

  
  const fetchDepartments = async (collegeId) => {
    try {
      const data = await apiFetch("/api/dean/departments?college_id=" + collegeId);
      setDepartmentsList(data.departments || []);
      if (data.departments && data.departments.length > 0) {
        setHeadDept(data.departments[0].dept_id); // dept_id እንዲያስቀምጥ ተስተካክሏል
      }
    } catch (err) { 
      console.error("Failed to fetch departments:", err); 
    }
  };

  const fetchCoursesList = async () => {
    try {
      const data = await apiFetch("/api/courses-list");
      setCoursesList(data.courses || []);
    } catch (err) { console.error(err); }
  };

  const fetchHeadTeachers = async () => {
    try {
      const deptId = user?.dept_id || JSON.parse(localStorage.getItem("ethio_uni_user") || "{}")?.dept_id; const data = await apiFetch(`/api/users?role=teacher&dept_id=${deptId}`);
      setHeadTeachers(data.users || []);
    } catch (err) { console.error(err); }
  };

  const fetchHeadCourses = async () => {
    try {
      const data = await apiFetch(`/api/courses-list`);
      const all = data.courses || [];
      const deptId = user?.dept_id || JSON.parse(localStorage.getItem("ethio_uni_user") || "{}")?.dept_id; setHeadCourses(all.filter(c => Number(c.dept_id) === Number(deptId)));
    } catch (err) { console.error(err); }
  };
  const fetchTeacherCourses = async (teacherCode) => {
    try {
      const data = await apiFetch(`/api/teacher/my-courses?teacher_id=${encodeURIComponent(teacherCode || user?.institution_id || "")}`);
      setTeacherCourses(Array.isArray(data.courses) ? data.courses : []);
      if (data.courses && data.courses.length > 0) {
        setExamCourse(data.courses[0].course_code);
        setGradeCourseCode(data.courses[0].course_code);
      }
    } catch (err) {
      console.error("Failed to fetch teacher courses:", err);
      setTeacherCourses([]);
    }
  };
  const fetchTeacherStudents = async (teacherCode) => {
    try {
      const data = await apiFetch(`/api/teacher/students?teacher_id=${teacherCode}`);
      setTeacherStudents(data.students || []);
    } catch (err) { console.error(err); }
  };

  const fetchChatHistory = async (studentId) => {
    try {
      const data = await apiFetch(`/api/student/chat-history?student_id=${studentId}`);
      setAiChat(data.history || []);
    } catch (err) { console.error(err); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      localStorage.removeItem("ethio_uni_token");
      localStorage.removeItem("ethio_uni_user");

      const data = await apiFetch("/api/login", {
        method: "POST",
        body: JSON.stringify({ institution_id: id, password })
      });

      if (data.token) {
        localStorage.setItem("ethio_uni_token", data.token);
        localStorage.setItem("ethio_uni_user", JSON.stringify(data.user));
        setUser(data.user);
        setProfileName(data.user.full_name || "");
        setPage("dashboard");
        fetchColleges();
        fetchCoursesList();
        fetchChatHistory(data.user.user_id);
        if (data.user.role === "dean" && data.user.college_id) fetchDepartments(data.user.college_id);
        if (data.user.role === "teacher") {
          fetchTeacherStudents(data.user.institution_id);
          fetchTeacherCourses(data.user.institution_id);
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

  // ================= VOICE (SPEECH TO TEXT & TEXT TO SPEECH) =================
  // ================= AUDIO RECORDING (MediaRecorder) =================
  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return alert("ይህ ብራውዘር ድምጽ መቅረጽ አይደግፍም።");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4" });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioPreviewUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Recording error:", err);
      alert("ድምጽ መቅረጽ አልተቻለም: " + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendVoiceMessage = async () => {
    if (!audioBlob) {
      return alert("እባክዎ መጀመሪያ ድምጽ ይቅረጹ!");
    }

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        try {
          const base64Audio = reader.result.split(",")[1];

          const userMessage = { role: "user", message: "🎤 [Voice Message]" };
          setAiChat(prev => [...prev, userMessage]);

          const data = await apiFetch("/api/ai/voice-chat", {
            method: "POST",
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: audioBlob.type || "audio/webm",
              userRole: user.role,
              userName: user.full_name
            })
          });

          const aiResponse = { role: "ai", message: data.reply };
          setAiChat(prev => [...prev, aiResponse]);
          speakText(data.reply);

          setAudioBlob(null);
          setAudioPreviewUrl("");
        } catch (err) {
          console.error("Voice send error:", err);
          alert("ድምጽ መላክ አልተቻለም: " + err.message);
        }
      };
    } catch (err) {
      console.error("FileReader error:", err);
      alert("ድምጽ ማንበብ አልተቻለም: " + err.message);
    }
  };
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return alert("ይህ ብራውዘር የድምጽ መልእክት አይደግፍም። እባክዎ Chrome ወይም Edge ይጠቀሙ።");
    }

    // የማይክ ፈቃድ መኖሩን ማረጋገጥ
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
          // ፈቃድ ተሰጥቷል - መቀረጽ ጀምር
          startRecognition(SpeechRecognition);
        })
        .catch((err) => {
          console.error("Mic permission error:", err);
          if (err.name === "NotAllowedError") {
            alert("ማይክሮፎን ፈቃድ አልተሰጠም! እባክዎ ብራውዘሩ ማይክ እንዲጠቀም ፈቃድ ይስጡ።");
          } else {
            alert("ማይክሮፎን ስህተት: " + err.message);
          }
        });
    } else {
      startRecognition(SpeechRecognition);
    }
  };

  const startRecognition = (SpeechRecognition) => {
    const recognition = new SpeechRecognition();
    recognition.lang = "am-ET";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setAiQuestion(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === "not-allowed") {
        alert("ማይክሮፎን ፈቃድ አልተሰጠም! እባክዎ ብራውዘሩ ማይክ እንዲጠቀም ፈቃድ ይስጡ።");
      } else if (event.error === "no-speech") {
        alert("ድምጽ አልተሰማም። እባክዎ እንደገና ይሞክሩ።");
      } else if (event.error === "network") {
        alert("የኔትወርክ ስህተት። እባክዎ ኢንተርኔትዎን ያረጋግጡ።");
      } else {
        alert("የድምጽ መልእክት ስህተት: " + event.error);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const speakText = (text) => {
    if (!voiceEnabled || !text) return;
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = /[\u1200-\u137F]/.test(text) ? "am-ET" : "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };
  const handleAskAI = async (e) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    const userMessage = { role: "user", message: aiQuestion };
    setAiChat([...aiChat, userMessage]);
    setAiQuestion("");

    try {
      await apiFetch("/api/student/save-chat", { method: "POST", body: JSON.stringify({ student_id: user.user_id, role: "user", message: userMessage.message }) });
    } catch (err) { console.error(err); }

    try {
      const data = await apiFetch("/api/ai/chat", { method: "POST", body: JSON.stringify({ message: userMessage.message, userRole: user.role, userName: user.full_name }) });
      const aiResponse = { role: "ai", message: data.reply }; speakText(data.reply); speakText(data.reply);
      setAiChat((prev) => [...prev, aiResponse]);
      try {
        await apiFetch("/api/student/save-chat", { method: "POST", body: JSON.stringify({ student_id: user.user_id, role: "ai", message: aiResponse.message }) });
      } catch (err) { console.error(err); }
    } catch (err) { alert("AI ምላሽ ማግኘት አልተቻለም: " + err.message); }
  };

  const handleClearChat = async () => {
    if (!window.confirm("ቻቱን ማጽዳት እንደሚፈልጉ እርግጠኛ ነዎት?")) return;
    try {
      await apiFetch(`/api/student/chat-history?student_id=${user.user_id}`, { method: "DELETE" });
      setAiChat([]);
    } catch (err) { alert("ቻት ማጽዳት አልተቻለም: " + err.message); }
  };

  const handleTextareaChange = (e) => {
    setAiQuestion(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = e.target.scrollHeight + "px";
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
      await apiFetch("/api/register-head", { method: "POST", body: JSON.stringify({ head_name: headName, head_id: headId, password: headPassword, dept_id: headDept, college_id: user.college_id }) });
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
      setStudentName(""); setStudentId(""); setStudentPassword(""); setStudentBatch(""); setStudentSemester(""); setStudentYear(""); setActiveForm("");
    } catch (err) { alert("ተማሪ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleRegisterCourse = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/register-course", { method: "POST", body: JSON.stringify({ course_code: courseCode, course_name: courseName, credit_hours: creditHours, dept_id: user.dept_id }) });
      alert("ኮርስ በተሳካ ሁኔታ ተመዝግቧል!");
      setCourseCode(""); setCourseName(""); setCreditHours(""); setActiveForm(""); fetchCoursesList();
    } catch (err) { alert("ኮርስ መመዝገብ አልተቻለም፡ " + err.message); }
  };

  const handleAssignCourse = async (e) => {
    e.preventDefault();
    try {
      if (!assignTeacherId || !assignCourseCode || !assignBatch || !assignSemester) {
        return alert("እባክዎ መምህር፣ ኮርስ፣ Batch እና Semester በትክክል ይምረጡ!");
      }
      await apiFetch("/api/assign-course", {
        method: "POST",
        body: JSON.stringify({
          teacher_id: assignTeacherId,
          course_code: assignCourseCode,
          dept_id: user.dept_id,
          batch: assignBatch,
          semester: assignSemester
        })
      });
      alert("ኮርስ ለመምህር በተሳካ ሁኔታ ተመድቧል!");
      setAssignTeacherId("");
      setAssignCourseCode("");
      setAssignBatch("");
      setAssignSemester("");
      setActiveForm("");
    } catch (err) {
      alert("ኮርስ መመደብ አልተቻለም፡ " + err.message);
    }
  };

  const fetchGrades = async () => {
    try {
      const data = await apiFetch(`/api/student-grades?dept_id=${user.dept_id}`);
      setGradesList(data.grades || []);
    } catch (err) { console.error(err); }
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

  const fetchUsers = async () => {
    try {
      const data = await apiFetch("/api/users");
      setUsersList(data.users || []);
    } catch (err) { console.error(err); }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("ይህን ተጠቃሚ ማጥፋት እንደሚፈልጉ እርግጠኛ ነዎት?")) return;
    try {
      await apiFetch(`/api/users/${userId}`, { method: "DELETE" });
      alert("ተጠቃሚው በተሳካ ሁኔታ ተጠፍቷል!");
      fetchUsers();
    } catch (err) { alert("ተጠቃሚ ማጥፋት አልተቻለም፡ " + err.message); }
  };

    const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      if (!examCourse || !examCode || !examBatch || !examSemester) {
        return alert("እባክዎ ኮርስ፣ የማረጋገጫ ኮድ፣ Batch እና Semester በትክክል ይምረጡ!");
      }
      const questionsArray = examQuestionsText.split(/[\n|]+/).map(q => q.trim()).filter(q => q !== "");
      if (questionsArray.length === 0) return alert("እባክህ ቢያንስ አንድ ጥያቄ አስገባ።");

      const res = await apiFetch("/api/teacher/create-exam", {
        method: "POST",
        body: JSON.stringify({
          course_code: examCourse.trim(),
          verification_code: examCode.trim(),
          teacher_id: user.institution_id,
          batch: examBatch.trim(),
          semester: examSemester.trim(),
          duration: Number(examDuration) || 30,
          questions: questionsArray
        }),
      });
      alert(res.message || "ፈተናው በተሳካ ሁኔታ ተፈጥሯል!");
      setExamCode(""); setExamCourse(""); setExamBatch(""); setExamSemester(""); setExamQuestionsText(""); setActiveForm("");
    } catch (err) { if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message); }
  };

  const getOrCreateDeviceId = () => {
    let deviceId = localStorage.getItem("inu_device_id");
    if (!deviceId) {
      deviceId = "dev_" + Math.random().toString(36).substring(2, 15) + "_" + Date.now();
      localStorage.setItem("inu_device_id", deviceId);
    }
    return deviceId;
  };
  const handleStartExam = async (e) => {
    e.preventDefault();
    try {
      if (!verifyCourse || !verifyCode) {
        return alert("እባክዎ የኮርስ ኮድ እና የማረጋገጫ ቁጥር ያስገቡ!");
      }
      const data = await apiFetch("/api/student/start-exam", {
        method: "POST",
        body: JSON.stringify({
          student_id: user.institution_id || user.user_id,
          course_code: verifyCourse.trim(),
          verification_code: verifyCode.trim()
        })
      });
      if (data.success) {
        // ጥያቄዎቹ በአንድ ረድፍ ከሆኑ በቁጥር መክፈል
        let qs = data.exam.questions;
        if (Array.isArray(qs) && qs.length === 1 && typeof qs[0] === "string" && /\d+\.\s/.test(qs[0])) {
          qs = qs[0].split(/(?=\d+\.\s)/).map(s => s.trim()).filter(Boolean);
          data.exam.questions = qs;
        }
        setActiveExam(data.exam);
        setTimeLeft(data.exam.duration * 60);
        setCurrentQuestionIndex(0);
        setTabSwitchCount(0);
        setActiveForm("takeExam");
      }
    } catch (err) {
      if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message);
    }
  };

  const handleSubmitExam = async () => {
    try {
      await apiFetch("/api/student/submit-exam", {
        method: "POST",
        body: JSON.stringify({ student_id: user.institution_id, exam_id: activeExam.exam_id, answers: studentAnswers }),
      });
      alert("ፈተናው በተሳካ ሁኔታ ጨርሷል!");
      setActiveExam(null); setStudentAnswers({}); setActiveForm("");
    } catch (err) { if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message); }
  };

  const fetchStudentsByBatch = async (batch, semester) => {
    try {
      if (!batch) {
        setBatchStudents([]);
        return;
      }
      const endpoint = user?.role === "head" ? "/api/head/students-by-batch" : "/api/teacher/students-by-batch";
      const deptParam = user?.role === "head" ? `&dept_id=${user.dept_id}` : "";
      const url = `${endpoint}?batch=${encodeURIComponent(batch)}&semester=${encodeURIComponent(semester || "")}${deptParam}`;
      const data = await apiFetch(url);
      setBatchStudents(Array.isArray(data.students) ? data.students : []);
    } catch (err) {
      console.error("Fetch students error:", err);
      setBatchStudents([]);
      alert("Error: " + err.message);
    }
  };

  const fetchStudentGrades = async () => {
    try {
      const data = await apiFetch(`/api/student/grades?student_id=${user.institution_id}`);
      setStudentGradesList(data.grades || []);
    } catch (err) { if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message); }
  };

  
  const calculateGrade = (mid = 0, assignment = 0, final = 0) => {
    const total = Number(mid || 0) + Number(assignment || 0) + Number(final || 0);
    if (total >= 90) return { total, letter: "A+" };
    if (total >= 85) return { total, letter: "A" };
    if (total >= 80) return { total, letter: "A-" };
    if (total >= 75) return { total, letter: "B+" };
    if (total >= 70) return { total, letter: "B" };
    if (total >= 65) return { total, letter: "B-" };
    if (total >= 60) return { total, letter: "C+" };
    if (total >= 50) return { total, letter: "C" };
    if (total >= 45) return { total, letter: "D" };
    return { total, letter: "F" };
  };
  const handleAddGrade = async (studentId) => {
    try {
      const inputs = gradeInputs[studentId] || {};
      const midVal = inputs.mid !== undefined && inputs.mid !== "" ? Number(inputs.mid) : 0;
      const assignVal = inputs.assignment !== undefined && inputs.assignment !== "" ? Number(inputs.assignment) : 0;
      const finalVal = inputs.final !== undefined && inputs.final !== "" ? Number(inputs.final) : 0;
      if (!gradeCourseCode || !gradeCourseCode.trim()) {
        return alert("Please enter a Course Code first!");
      }
      await apiFetch("/api/teacher/add-grade", {
        method: "POST",
        body: JSON.stringify({
          student_id: studentId,
          course_code: gradeCourseCode.trim(),
          mid: midVal,
          assignment: assignVal,
          final: finalVal
        })
      });
      alert("Grade saved successfully!");
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const fetchTeacherExams = async () => {
    try {
      const data = await apiFetch(`/api/teacher/my-exams?teacher_id=${user.institution_id}`);
      setTeacherExams(data.exams || []);
    } catch (err) { if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message); }
  };

  const fetchExamResults = async (examId) => {
    try {
      const data = await apiFetch(`/api/teacher/exam-results?exam_id=${examId}`);
      setExamResults(data.results || []);
    } catch (err) { if (err.message && (err.message.includes("Session expired") || err.message.includes("logged in from another device") || err.message.includes("Invalid or expired token"))) { alert("ክፍለ-ጊዜዎ አልፏል ወይም በሌላ ዲቫይስ ገብተዋል። እባክዎ እንደገና ይግቡ።"); localStorage.clear(); window.location.reload(); return; } alert("ስህተት: " + err.message); }
  };

  return (
    <div>
      <nav className="navbar">
        <div className="nav-logo" onClick={() => setPage("home")} style={{ cursor: 'pointer' }}>
          <img src="/injibara-logo.png.jpg" alt="INU Logo" style={{ height: '45px', marginRight: '10px', verticalAlign: 'middle' }} onError={(e) => e.target.style.display = 'none'} />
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
              <div className="gallery-item">
                <img src="/download.jpg" alt="Main Campus Square" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">1. ዋናው አደባባይ (Main Campus Square)</div>
                <p className="campus-desc">የእንጅባራ ዩኒቨርሲቲ ማዕከላዊ አደባባይ — ለተማሪዎች መሰብሰቢያ፣ ለባህላዊ ዝግጅቶችና ለተለያዩ የግቢ እንቅስቃሴዎች የሚያገለግል ሰፊ እና ማራኪ ቦታ።</p>
              </div>
              <div className="gallery-item">
                <img src="/maxresdefault.jpg" alt="Classroom Building and Lab" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">2. መማሪያ ህንጻ እና ላብ (Classroom & Laboratory)</div>
                <p className="campus-desc">ዘመናዊ መማሪያ ክፍሎችንና ሳይንሳዊ ላቦራቶሪዎችን የያዘ ህንጻ — ተማሪዎች በተግባራዊ ሙከራና በንድፈ ሀሳብ እውቀታቸውን የሚያጎለብቱበት።</p>
              </div>
              <div className="gallery-item">
                <img src="/photo_2.jpg" alt="Main Campus Gate" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">3. ዋና መግቢያ (Main Campus Gate)</div>
                <p className="campus-desc">የእንጅባራ ዩኒቨርሲቲ ዋና መግቢያ በር — ጎብኚዎችንና ተማሪዎችን በሰላም የሚቀበል፣ የተቋሙን መለያ የሚያሳይ ውብ መግቢያ።</p>
              </div>
              <div className="gallery-item">
                <img src="/INU_Conference_01.png" alt="International Conference" onError={(e) => e.target.src = "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop"} />
                <div className="gallery-caption">4. ዓለም አቀፍ ጉባኤ (International Conference)</div>
                <p className="campus-desc">የዓለም አቀፍ ጉባኤ፡ AI፣ የሳይበር ደህንነት እና ዲጂታል ኢኮኖሚ — በግንቦት 16, 2026 በኢንጅባራ ዩኒቨርሲቲ ዋና ካምፓስ።</p>
              </div>
            </div>
          </section>
          <section className="info-section">
            <div className="info-card">
              <h3>🎓 About INU Hub</h3>
              <p>INU Hub is the official digital campus portal of Injibara University, integrating academic management, online examinations, AI assistance, and Telegram services for students and staff. It is designed to modernize academic workflows and provide 24/7 support in Amharic and English.</p>
            </div>
            <div className="info-card">
              <h3>🤖 Telegram Bot (@INU_STU_BOT)</h3>
              <p>Check your grades (Mid, Assignment, Final) and ask AI questions anytime via Telegram. Just send your Student ID (e.g., s1234) or course code + ID (e.g., DS001 s1234) to our bot. It works even on low-bandwidth connections.</p>
            </div>
            <div className="info-card">
              <h3>🌍 First International Conference</h3>
              <p>AI, Cybersecurity, and Digital Economy. Join us on May 16, 2026 at Injibara University main campus. This conference brings together researchers, industry experts, and students to explore emerging technologies.</p>
            </div>
          </section>

          <section className="info-section" style={{ marginTop: '25px' }}>
            <div className="info-card">
              <h3>🏛️ About Injibara University</h3>
              <p>Established in 2015 in Awi Zone, Amhara Region, INU is committed to quality education, problem-solving research, and community service. The university features a green campus, modern laboratories, and diverse colleges serving thousands of students.</p>
            </div>
            <div className="info-card">
              <h3>💻 About This Website</h3>
              <p>INU Hub is a full-stack web application built with React, Node.js, Express, and MySQL. It provides role-based dashboards for Admins, Deans, Heads, Teachers, and Students, including proctored online exams and grade management.</p>
            </div>
            <div className="info-card">
              <h3>📱 Telegram Integration</h3>
              <p>Our Telegram bot (@INU_STU_BOT) allows students to retrieve their grades and chat with our AI assistant without opening a browser. It supports both Amharic and English queries and connects directly to the university database.</p>
            </div>
          </section>
        </div>
      )}

      {page === "about" && (
        <div className="about-page-wrapper">
          <div className="about-hero">
            <h1>About Injibara University</h1>
            <p>Discover our history, our mission, and how we are integrating Artificial Intelligence to serve our community better.</p>
          </div>
          <div className="about-grid">
            <div className="about-card">
              <div className="about-icon">🏫</div>
              <h2>Injibara University (INU)</h2>
              <p>
                Injibara University is a public higher education institution located in Injibara, Awi Zone, Amhara Region, Ethiopia. 
                Established in 2015, the university is committed to providing quality education, fostering research, and serving the community. 
                With a beautiful green campus, modern facilities, and a dedication to exploring creative potentials, INU is shaping the future leaders of Ethiopia.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">🤖</div>
              <h2>AI-Powered Chatbot</h2>
              <p>
                Our AI Chatbot is designed to assist students, staff, and visitors with instant answers. 
                Whether you need information about campus life, academic schedules, exams, or general inquiries, our intelligent assistant is available 24/7. 
                It also integrates with Telegram, allowing you to check your grades (Mid, Assignment, Final) and access campus services directly from your phone.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">🎯</div>
              <h2>Our Mission</h2>
              <p>
                To produce competent, ethical, and innovative graduates through quality education, problem-solving research, and community service. 
                We strive to create a conducive learning environment that empowers students to reach their full potential.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">👁️</div>
              <h2>Our Vision</h2>
              <p>
                To be a leading and competitive university in teaching, research, and community engagement in Ethiopia and across Africa. 
                We envision a future where technology and education work hand in hand to solve real-world problems.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">🌐</div>
              <h2>About INU Hub Website</h2>
              <p>
                INU Hub is built with modern web technologies (React, Node.js, MySQL) and deployed on Render. 
                It provides a unified interface for Admins, Deans, Department Heads, Teachers, and Students to manage academic workflows, 
                take proctored online exams, and access AI-powered support in Amharic and English.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">📱</div>
              <h2>Telegram Bot Integration</h2>
              <p>
                Our Telegram bot (<strong>@INU_STU_BOT</strong>) lets students query their grades and ask AI questions without opening a browser. 
                It supports both all-course grade lookup and specific course lookup, making academic info accessible even on low-bandwidth connections.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">🏛️</div>
              <h2>Academic Structure & Colleges</h2>
              <p>
                Injibara University is organized into multiple colleges and departments, including Computing and Informatics, Natural and Computational Sciences, Business and Economics, Social Sciences, and Agricultural Sciences. Each department is led by a Head who reports to the College Dean, ensuring clear academic governance.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">💻</div>
              <h2>Technology Stack of INU Hub</h2>
              <p>
                INU Hub is built using modern web technologies: React (Vite) for the frontend, Node.js and Express for the backend REST API, and a MySQL relational database hosted in the cloud. It uses JWT-based authentication, role-based access control (RBAC), and integrates Google Gemini for AI chat and Telegram Bot API for messaging.
              </p>
            </div>
            <div className="about-card">
              <div className="about-icon">🎯</div>
              <h2>Core Features</h2>
              <p>
                Key features include hierarchical user registration (Admin → Dean → Head → Teacher → Student), batch and semester-based student management, grade entry and viewing, online examinations with verification codes and tab-switch proctoring, institutional news posting, and a bilingual AI assistant.
              </p>
            </div>
          </div>
        </div>
      )}

      {page === "login" && (
        <div className="login-container-dark">
          <div className="login-card-dark">
            <div className="login-glow-circle">
              <img src="/injibara-logo.png.jpg" alt="INU Logo" onError={(e) => e.target.style.display = 'none'} />
              <h3 className="welcome-text">WELCOME</h3>
              <p className="sub-welcome-text" style={{ color: '#facc15', fontWeight: 'bold' }}>እንጅባራ ዩኒቨርሲቲ</p>
            </div>
            <form onSubmit={handleLogin} className="dark-form">
              {error && <div className="error-text-dark">{error}</div>}
              <div className="form-group-dark">
                <label>Student ID / Staff Code</label>
                <input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. STU001" required />
              </div>
              <div className="form-group-dark">
                <label>Password</label>
                <div className="password-input-wrapper">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? "👁️" : "🙈"}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn-submit-dark" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      )}

      {page === "dashboard" && user && (
        <div className="dashboard-wrapper">
          <div className="dashboard-overlay"></div>
          <div className="dashboard-content">
            <div className="welcome-card student-portal-card" onClick={() => setShowActions(!showActions)}
              style={{ cursor: 'pointer', transition: 'all 0.3s ease', background: 'rgba(6, 21, 46, 0.9)', border: '1px solid #38bdf8', boxShadow: '0 0 30px rgba(56, 189, 248, 0.2)', borderRadius: '20px', padding: '40px', textAlign: 'center', maxWidth: '800px', margin: '0 auto' }}>
              <h1 style={{ color: '#facc15', fontSize: '32px', marginBottom: '16px' }}>እንኳን ደህና መጡ {user.full_name || "ተጠቃሚ"}</h1>
              <h2 style={{ color: '#38bdf8', fontSize: '20px', fontWeight: 'normal', marginBottom: showActions ? '30px' : '0' }}>ሚናዎ፡ {user.role ? user.role.toUpperCase() : "STUDENT"}</h2>
              
              {!showActions && <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '20px' }}>(ተግባራትን ለማየት እዚህ ይጫኑ)</p>}
              
              {showActions && (
                <div className="dashboard-actions-grid">
                  {user.role === "admin" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerDean")}>Register Dean</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerCollege")}>Register College</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Add News</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("manageUsers"); fetchUsers(); }}>Manage Users</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("settings")}>Settings</button>
                    </>
                  )}
                  {user.role === "dean" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("registerDepartment")}>Register Department</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("registerHead"); fetchDepartments(user.college_id); }}>Register Head</button>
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
                      <button className="dash-action-btn" onClick={() => { setActiveForm("assignCourse"); setTimeout(() => { fetchHeadTeachers(); fetchHeadCourses(); }, 100); }}>Assign Course</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("headViewStudentsByBatch")}>View Students by Batch</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("viewGrades"); fetchGrades(); }}>View Grades</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("manageTeachers"); fetchUsers(); }}>Manage Teachers</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("postNews")}>Post News</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {user.role === "teacher" && (
                    <>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("teacherStudents"); fetchTeacherStudents(user.institution_id); }}>My Students</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("viewStudentsByBatch")}>View Students by Batch</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("addGrades"); fetchTeacherCourses(user.institution_id); }}>Add/Manage Grades</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("createExam"); fetchTeacherCourses(user.institution_id); }}>Create Exam</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("viewExamResults"); fetchTeacherExams(); }}>View Exam Results</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                  {user.role === "student" && (
                    <>
                      <button className="dash-action-btn" onClick={() => setActiveForm("aiChat")}>AI ረዳት</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("examVerification")}>Online Exam</button>
                      <button className="dash-action-btn" onClick={() => { setActiveForm("viewMyGrades"); fetchStudentGrades(); }}>My Grades</button>
                      <button className="dash-action-btn" onClick={() => window.open("https://t.me/inu_info_bot", "_blank")}>Telegram Link</button>
                      <button className="dash-action-btn" onClick={() => setActiveForm("editProfile")}>Edit Profile</button>
                    </>
                  )}
                </div>
              )}
            </div>

            {activeForm === "aiChat" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ color: '#facc15', margin: 0 }}>AI ረዳት</h3>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => { setVoiceEnabled(!voiceEnabled); if (voiceEnabled) stopSpeaking(); }}
                      style={{ background: voiceEnabled ? '#16a34a' : '#64748b', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
                    >
                      {voiceEnabled ? "🔊 ድምጽ በርቷል" : "🔇 ድምጽ ጠፍቷል"}
                    </button>
                    <button type="button" onClick={handleClearChat} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontSize: '14px' }}>ቻት አጽዳ</button>
                  </div>
                </div>

                <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '20px', padding: '15px', background: 'rgba(0,0,0,0.3)', borderRadius: '10px' }}>
                  {aiChat.map((msg, i) => (
                    <div key={i} style={{ marginBottom: '15px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                      <div style={{ display: 'inline-block', padding: '10px 15px', borderRadius: '10px', background: msg.role === 'user' ? '#0284c7' : '#1e3a5f', color: '#fff', maxWidth: '85%', textAlign: 'left', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {msg.message || msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAskAI} className="admin-form">
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={isRecording ? stopRecording : startRecording}
                      style={{
                        background: isRecording ? '#dc2626' : '#0284c7',
                        color: '#fff',
                        border: 'none',
                        padding: '10px 16px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        animation: isRecording ? 'pulse 1s infinite' : 'none'
                      }}
                    >
                      {isRecording ? "⏹️ ቀረጻ አቁም" : "🎤 ድምጽ ቅረጽ"}
                    </button>
                    {audioPreviewUrl && !isRecording && (
                      <>
                        <audio controls src={audioPreviewUrl} style={{ height: '40px' }} />
                        <button
                          type="button"
                          onClick={sendVoiceMessage}
                          style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          📤 ላክ
                        </button>
                      </>
                    )}
                    {isSpeaking && (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        style={{ background: '#f59e0b', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        🔇 ንግግር አቁም
                      </button>
                    )}
                  </div>
                  <textarea
                    placeholder="ጥያቄህን ጻፍ ወይም 🎤 በድምጽ ጠይቅ..."
                    value={aiQuestion}
                    onChange={handleTextareaChange}
                    required
                    rows={1}
                    style={{ resize: 'none', overflow: 'hidden', minHeight: '50px', maxHeight: '150px', width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a5f', background: 'rgba(11, 31, 58, 0.8)', color: '#fff', fontSize: '15px', fontFamily: 'inherit' }}
                  />
                  <button type="submit" className="btn-admin" style={{ marginTop: '10px' }}>ላክ</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>ዝጋ</button>
                </form>
              </div>
            )}

            {activeForm === "registerDean" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Register a New Dean</h3>
                <form onSubmit={handleRegisterDean} className="admin-form">
                  <input type="text" placeholder="Dean Full Name" value={deanName} onChange={(e) => setDeanName(e.target.value)} required />
                  <input type="text" placeholder="Dean ID (e.g. DEAN001)" value={deanId} onChange={(e) => setDeanId(e.target.value)} required />
                  <input type="password" placeholder="Password" value={deanPassword} onChange={(e) => setDeanPassword(e.target.value)} required />
                  <select value={deanCollege} onChange={(e) => setDeanCollege(e.target.value)}>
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
                    {departmentsList.map((d) => (
                      <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
                    ))}
                  </select>
                  <button type="submit" className="btn-admin">Register Head</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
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
                    <option value="Batch 1">Batch 1</option>
                    <option value="Batch 2">Batch 2</option>
                    <option value="Batch 3">Batch 3</option>
                    <option value="Batch 4">Batch 4</option>
                    <option value="Batch 5">Batch 5</option>
                    <option value="Batch 6">Batch 6</option>
                    <option value="Batch 7">Batch 7</option>
                  </select>
                  <select value={studentSemester} onChange={(e) => setStudentSemester(e.target.value)} required>
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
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
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '550px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Assign Course to Teacher</h3>
                <form onSubmit={handleAssignCourse} className="admin-form">
                  <select
                    value={assignTeacherId}
                    onChange={(e) => setAssignTeacherId(e.target.value)}
                    required
                    style={{ width: '100%', padding: '12px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">-- Select Teacher --</option>
                    {headTeachers.map((t) => (
                      <option key={t.user_id} value={t.institution_id}>
                        {t.full_name} ({t.institution_id})
                      </option>
                    ))}
                  </select>

                  <select
                    value={assignCourseCode}
                    onChange={(e) => setAssignCourseCode(e.target.value)}
                    required
                    style={{ width: '100%', padding: '12px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">-- Select Course --</option>
                    {headCourses.map((c) => (
                      <option key={c.course_code} value={c.course_code}>
                        {c.course_code} - {c.course_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={assignBatch}
                    onChange={(e) => setAssignBatch(e.target.value)}
                    required
                    style={{ width: '100%', padding: '12px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Batch</option>
                    {[...Array(7)].map((_, i) => (
                      <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                    ))}
                  </select>

                  <select
                    value={assignSemester}
                    onChange={(e) => setAssignSemester(e.target.value)}
                    required
                    style={{ width: '100%', padding: '12px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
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
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Score</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradesList.map((g, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{g.full_name}</td>
                        <td style={{ padding: '10px' }}>{g.institution_id}</td>
                        <td style={{ padding: '10px' }}>{g.score}</td>
                        <td style={{ padding: '10px' }}>{g.grade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "manageTeachers" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Manage Teachers</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.filter(u => u.role === "teacher").map((u) => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{u.institution_id}</td>
                        <td style={{ padding: '10px' }}>{u.full_name}</td>
                        <td style={{ padding: '10px' }}>{u.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "teacherStudents" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>My Students</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Batch</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Course</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherStudents.map((s) => (
                      <tr key={s.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{s.full_name}</td>
                        <td style={{ padding: '10px' }}>{s.institution_id}</td>
                        <td style={{ padding: '10px' }}>{s.batch}</td>
                        <td style={{ padding: '10px' }}>{s.course_code}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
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
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    required
                  />

                  <div className="password-input-wrapper" style={{ position: 'relative', width: '100%' }}>
                    <input
                      type={showProfilePassword ? "text" : "password"}
                      placeholder="New Password (leave blank to keep)"
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      style={{ width: '100%', paddingRight: '48px', boxSizing: 'border-box' }}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowProfilePassword(!showProfilePassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '18px',
                        padding: '0',
                        margin: '0',
                        width: 'auto',
                        height: 'auto',
                        zIndex: 10
                      }}
                    >
                      {showProfilePassword ? "👁️" : "🙈"}
                    </button>
                  </div>

                  <button type="submit" className="btn-admin">Update Profile</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "manageUsers" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Manage Users</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>ID</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Role</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{u.institution_id}</td>
                        <td style={{ padding: '10px' }}>{u.full_name}</td>
                        <td style={{ padding: '10px' }}>{u.role}</td>
                        <td style={{ padding: '10px' }}>
                          <button onClick={() => handleDeleteUser(u.user_id)} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "createExam" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Create Online Exam</h3>
                <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '15px' }}>
                  ጥያቄዎችን እያንዳንዱን በአዲስ መስመር (Enter) ይለያዩ። ለምሳሌ፡ <br/>
                  1. ፀሐይ በምስራቅ ትወጣለች? T/F <br/>
                  2. 1+1 ስንት ነው? A)1 B)2 C)3
                </p>
                <form onSubmit={handleCreateExam} className="admin-form">
                  <select value={examCourse} onChange={(e) => setExamCourse(e.target.value)} required style={{ padding: '12px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px', width: '100%' }}>
                    <option value="">-- Select Assigned Course --</option>
                    {teacherCourses.map((c, idx) => (
                      <option key={idx} value={c.course_code}>
                        {c.course_code} - {c.course_name || "Course"} {c.batch ? `(${c.batch})` : ""}
                      </option>
                    ))}
                  </select>
                  <input type="text" placeholder="Verification Code (e.g. 1234)" value={examCode} onChange={(e) => setExamCode(e.target.value)} required />
                  <select value={examBatch} onChange={(e) => setExamBatch(e.target.value)} required>
                    <option value="">Select Batch</option>
                    <option value="Batch 1">Batch 1</option>
                    <option value="Batch 2">Batch 2</option>
                    <option value="Batch 3">Batch 3</option>
                    <option value="Batch 4">Batch 4</option>
                    <option value="Batch 5">Batch 5</option>
                    <option value="Batch 6">Batch 6</option>
                    <option value="Batch 7">Batch 7</option>
                  </select>
                  <select value={examSemester} onChange={(e) => setExamSemester(e.target.value)} required>
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                  <input type="number" placeholder="Duration (in minutes)" value={examDuration} onChange={(e) => setExamDuration(e.target.value)} required />
                  <textarea 
                    placeholder="ጥያቄዎችን እዚህ ጻፍ (እያንዳንዱን በአዲስ መስመር ለያያቸው)..." 
                    value={examQuestionsText} onChange={(e) => setExamQuestionsText(e.target.value)} 
                    required rows="10" style={{ width: '100%', padding: '10px', background: 'rgba(11, 31, 58, 0.8)', color: '#fff', border: '1px solid #1e3a5f', borderRadius: '8px' }}
                  />
                  <button type="submit" className="btn-admin">Generate & Send Exam</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Cancel</button>
                </form>
              </div>
            )}

            {activeForm === "examVerification" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>የፈተና ማረጋገጫ</h3>
                <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '15px' }}>
                  እባክህ መምህሩ የሰጠህን የኮርስ ኮድ እና የፈተና ቁጥር አስገባ።
                </p>
                <form onSubmit={handleStartExam} className="admin-form">
                  <input type="text" placeholder="Course Code (e.g. CS101)" value={verifyCourse} onChange={(e) => setVerifyCourse(e.target.value)} required />
                  <input type="text" placeholder="Verification Code" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} required />
                  <button type="submit" className="btn-admin">ፈተና ጀምር</button>
                  <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>ዝጋ</button>
                </form>
              </div>
            )}

            {activeForm === "takeExam" && activeExam && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '900px', margin: '30px auto', padding: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ color: '#facc15', margin: 0 }}>ፈተና: {activeExam.course_code}</h3>
                  <h3 style={{ color: '#dc2626', margin: 0 }}>⏱️ {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</h3>
                </div>

                {/* የጥያቄ ቁጥር ማስመረጫ ቁልፎች */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px', padding: '12px', background: 'rgba(0,0,0,0.3)', borderRadius: '10px' }}>
                  {activeExam.questions.map((_, idx) => {
                    const answered = studentAnswers[idx] !== undefined && studentAnswers[idx] !== "";
                    const isCurrent = idx === currentQuestionIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentQuestionIndex(idx)}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '8px',
                          border: isCurrent ? '2px solid #facc15' : '1px solid #38bdf8',
                          background: isCurrent ? '#0284c7' : answered ? '#16a34a' : 'rgba(11, 31, 58, 0.8)',
                          color: '#fff',
                          fontWeight: 'bold',
                          fontSize: '15px',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* የአሁኑ ጥያቄ */}
                <div style={{ padding: '25px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                  <p style={{ color: '#38bdf8', fontWeight: 'bold', marginBottom: '15px', fontSize: '16px' }}>
                    ጥያቄ {currentQuestionIndex + 1} ከ {activeExam.questions.length}
                  </p>
                  <p style={{ color: '#fff', fontSize: '18px', marginBottom: '20px', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                    {activeExam.questions[currentQuestionIndex]}
                  </p>

                  {/* የመልስ ምርጫ */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(() => {
                      const q = activeExam.questions[currentQuestionIndex] || "";

                      // 1. True / False ጥያቄ
                      if (/\bTrue\b/i.test(q) && /\bFalse\b/i.test(q)) {
                        return ["True", "False"].map((opt) => (
                          <label
                            key={opt}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              color: '#e0f2fe',
                              fontSize: '16px',
                              cursor: 'pointer',
                              padding: '12px',
                              borderRadius: '8px',
                              background: studentAnswers[currentQuestionIndex] === opt ? 'rgba(2, 132, 199, 0.4)' : 'rgba(11, 31, 58, 0.6)',
                              border: studentAnswers[currentQuestionIndex] === opt ? '1px solid #facc15' : '1px solid #1e3a5f'
                            }}
                          >
                            <input
                              type="radio"
                              name={`q-${currentQuestionIndex}`}
                              value={opt}
                              checked={studentAnswers[currentQuestionIndex] === opt}
                              onChange={(e) => setStudentAnswers({ ...studentAnswers, [currentQuestionIndex]: e.target.value })}
                            />
                            <span>{opt}</span>
                          </label>
                        ));
                      }

                      // 2. Multiple Choice (A) B) C) D)) ጥያቄ
                      const optionMatches = [...q.matchAll(/([A-D])\)\s*([\s\S]*?)(?=\s*[A-D]\)|$)/gi)];
                      if (optionMatches.length > 0) {
                        return optionMatches.map((match) => {
                          const optLetter = match[1].toUpperCase();
                          const optText = match[2].trim();
                          return (
                            <label
                              key={optLetter}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                color: '#e0f2fe',
                                fontSize: '16px',
                                cursor: 'pointer',
                                padding: '12px',
                                borderRadius: '8px',
                                background: studentAnswers[currentQuestionIndex] === optLetter ? 'rgba(2, 132, 199, 0.4)' : 'rgba(11, 31, 58, 0.6)',
                                border: studentAnswers[currentQuestionIndex] === optLetter ? '1px solid #facc15' : '1px solid #1e3a5f'
                              }}
                            >
                              <input
                                type="radio"
                                name={`q-${currentQuestionIndex}`}
                                value={optLetter}
                                checked={studentAnswers[currentQuestionIndex] === optLetter}
                                onChange={(e) => setStudentAnswers({ ...studentAnswers, [currentQuestionIndex]: e.target.value })}
                              />
                              <span><strong>{optLetter})</strong> {optText}</span>
                            </label>
                          );
                        });
                      }

                      // 3. ክፍት ጥያቄ (Fill in the blank)
                      return (
                        <textarea
                          placeholder="መልስህን እዚህ ጻፍ..."
                          value={studentAnswers[currentQuestionIndex] || ""}
                          onChange={(e) => setStudentAnswers({ ...studentAnswers, [currentQuestionIndex]: e.target.value })}
                          style={{ width: '100%', padding: '15px', background: 'rgba(11, 31, 58, 0.8)', color: '#fff', border: '1px solid #1e3a5f', borderRadius: '8px', minHeight: '100px', fontSize: '16px' }}
                        />
                      );
                    })()}
                  </div>
                </div>

                {/* የNext / Back / Submit ቁልፎች */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '25px', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-admin"
                    onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                    disabled={currentQuestionIndex === 0}
                    style={{ opacity: currentQuestionIndex === 0 ? 0.5 : 1, padding: '12px 25px' }}
                  >
                    ⬅ Back
                  </button>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    {currentQuestionIndex < activeExam.questions.length - 1 ? (
                      <button
                        type="button"
                        className="btn-admin"
                        onClick={() => setCurrentQuestionIndex(prev => Math.min(activeExam.questions.length - 1, prev + 1))}
                        style={{ padding: '12px 25px' }}
                      >
                        Next ➡
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-admin"
                        onClick={handleSubmitExam}
                        style={{ background: '#16a34a', padding: '12px 25px' }}
                      >
                        ጨርስ እና አስገባ ✅
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeForm === "settings" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '500px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>System Settings</h3>
                <p>System configurations will appear here (Coming Soon).</p>
                <button type="button" className="btn-admin" style={{ background: '#dc2626' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

            {activeForm === "headViewStudentsByBatch" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '800px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>My Department Students by Batch</h3>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                  <select
                    value={selectedBatchForStudents}
                    onChange={(e) => setSelectedBatchForStudents(e.target.value)}
                    style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Batch</option>
                    {[...Array(7)].map((_, i) => (
                      <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                    ))}
                  </select>
                  <select
                    value={selectedSemesterForStudents}
                    onChange={(e) => setSelectedSemesterForStudents(e.target.value)}
                    style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchStudentsByBatch(selectedBatchForStudents, selectedSemesterForStudents)}
                    className="btn-admin"
                    style={{ padding: '10px 24px' }}
                  >
                    Filter
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', minWidth: '500px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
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
                </div>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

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

            {activeForm === "addGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '950px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>Add/Manage Grades</h3>
                <select
                  value={gradeCourseCode}
                  onChange={(e) => setGradeCourseCode(e.target.value)}
                  style={{ marginBottom: '15px', width: '100%', padding: '10px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                >
                  <option value="">-- Select Assigned Course --</option>
                  {teacherCourses.map((c, idx) => (
                    <option key={idx} value={c.course_code}>
                      {c.course_code} - {c.course_name || "Course"} {c.batch ? `(${c.batch})` : ""}
                    </option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
                  <select
                    value={selectedBatchForStudents}
                    onChange={(e) => setSelectedBatchForStudents(e.target.value)}
                    style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Batch</option>
                    {[...Array(7)].map((_, i) => (
                      <option key={i + 1} value={`Batch ${i + 1}`}>Batch {i + 1}</option>
                    ))}
                  </select>
                  <select
                    value={selectedSemesterForStudents}
                    onChange={(e) => setSelectedSemesterForStudents(e.target.value)}
                    style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8', borderRadius: '8px' }}
                  >
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchStudentsByBatch(selectedBatchForStudents, selectedSemesterForStudents)}
                    className="btn-admin"
                    style={{ padding: '10px 24px' }}
                  >
                    Filter
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Student ID</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Name</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Mid</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Assignment</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Final</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Grade</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batchStudents.map((s, idx) => {
                        const inputs = gradeInputs[s.institution_id] || {};
                        const { total, letter } = calculateGrade(inputs.mid, inputs.assignment, inputs.final);
                        return (
                          <tr key={s.user_id || s.institution_id || idx} style={{ borderBottom: '1px solid #1e3a5f' }}>
                            <td style={{ padding: '10px' }}>{s.institution_id}</td>
                            <td style={{ padding: '10px' }}>{s.full_name}</td>
                            <td style={{ padding: '10px' }}>
                              <input
                                type="number"
                                placeholder="0"
                                value={inputs.mid ?? ""}
                                onChange={(e) => setGradeInputs({
                                  ...gradeInputs,
                                  [s.institution_id]: { ...gradeInputs[s.institution_id], mid: e.target.value }
                                })}
                                style={{ width: '70px', padding: '6px', borderRadius: '6px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8' }}
                              />
                            </td>
                            <td style={{ padding: '10px' }}>
                              <input
                                type="number"
                                placeholder="0"
                                value={inputs.assignment ?? ""}
                                onChange={(e) => setGradeInputs({
                                  ...gradeInputs,
                                  [s.institution_id]: { ...gradeInputs[s.institution_id], assignment: e.target.value }
                                })}
                                style={{ width: '70px', padding: '6px', borderRadius: '6px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8' }}
                              />
                            </td>
                            <td style={{ padding: '10px' }}>
                              <input
                                type="number"
                                placeholder="0"
                                value={inputs.final ?? ""}
                                onChange={(e) => setGradeInputs({
                                  ...gradeInputs,
                                  [s.institution_id]: { ...gradeInputs[s.institution_id], final: e.target.value }
                                })}
                                style={{ width: '70px', padding: '6px', borderRadius: '6px', background: '#0b1f3a', color: '#fff', border: '1px solid #38bdf8' }}
                              />
                            </td>
                            <td style={{ padding: '10px', fontWeight: 'bold', color: '#facc15' }}>
                              {total} ({letter})
                            </td>
                            <td style={{ padding: '10px' }}>
                              <button
                                type="button"
                                onClick={() => handleAddGrade(s.institution_id)}
                                style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <button type="button" className="btn-admin" style={{ background: '#dc2626', marginTop: '20px' }} onClick={() => setActiveForm("")}>Close</button>
              </div>
            )}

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

            {activeForm === "viewMyGrades" && (
              <div className="admin-card" style={{ marginTop: '30px', maxWidth: '700px', margin: '30px auto' }}>
                <h3 style={{ color: '#facc15' }}>My Grades</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff', marginTop: '20px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #38bdf8' }}>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Course</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Mid</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Assignment</th>
                      <th style={{ padding: '10px', textAlign: 'left' }}>Final</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentGradesList.map((g, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #1e3a5f' }}>
                        <td style={{ padding: '10px' }}>{g.course_code}</td>
                        <td style={{ padding: '10px' }}>{g.mid}</td>
                        <td style={{ padding: '10px' }}>{g.assignment}</td>
                        <td style={{ padding: '10px' }}>{g.final}</td>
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


































































