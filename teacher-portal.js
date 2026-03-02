// SkyLift — Teacher Portal JavaScript v2.0

document.addEventListener('DOMContentLoaded', function () {

  /* ── Helpers ─────────────────────────────────────────── */
  const DB = {
    get:  key => JSON.parse(localStorage.getItem('skylift_' + key) || '[]'),
    set:  (key, val) => localStorage.setItem('skylift_' + key, JSON.stringify(val)),
    push: (key, item) => { const a = DB.get(key); a.push(item); DB.set(key, a); },
  };

  function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
    t.className = 'toast toast-' + type + ' show';
    setTimeout(() => t.classList.remove('show'), 4000);
  }

  function fmtDate(iso) {
    return iso ? new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  }

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])
    );
  }

  /* ── Auth ────────────────────────────────────────────── */
  const loginScreen = document.getElementById('teacherLoginScreen');
  const dashboardEl = document.getElementById('teacherDashboard');
  const loginForm   = document.getElementById('teacherLoginForm');
  const logoutBtn   = document.getElementById('teacherLogoutBtn');

  let currentTeacher = JSON.parse(sessionStorage.getItem('skyTeacher') || 'null');
  if (currentTeacher) showDashboard(currentTeacher);

  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const u = document.getElementById('teacherLoginUsername').value.trim();
      const p = document.getElementById('teacherLoginPassword').value;
      const errEl = document.getElementById('teacherLoginError');

      const teachers = DB.get('teachers');
      const teacher  = teachers.find(t => t.username.toLowerCase() === u.toLowerCase() && t.password === p);

      if (teacher) {
        sessionStorage.setItem('skyTeacher', JSON.stringify(teacher));
        currentTeacher = teacher;
        errEl.style.display = 'none';
        showDashboard(teacher);
      } else {
        errEl.style.display = 'block';
        errEl.textContent = '❌ Invalid credentials. Please contact admin if you need assistance.';
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      sessionStorage.removeItem('skyTeacher');
      location.reload();
    });
  }

  function showDashboard(teacher) {
    loginScreen.style.display = 'none';
    dashboardEl.style.display = 'flex';

    const initials = (teacher.fullName || teacher.username).split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    setEl('teacherName', teacher.fullName || teacher.username);
    setEl('sidebarTeacherName', teacher.fullName || teacher.username);
    setEl('sidebarTeacherSubject', teacher.subject || 'Teacher');
    const avEl = document.getElementById('teacherAvatarLetter');
    if (avEl) avEl.textContent = initials;

    tLoadPage('dashboard');
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* ── Navigation ──────────────────────────────────────── */
  window.tSwitchPage = function (page) {
    tLoadPage(page);
  };

  function tLoadPage(page) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navEl) navEl.classList.add('active');

    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) pageEl.style.display = 'block';

    const titles = {
      dashboard: 'Dashboard', classes: 'My Classes', materials: 'Class Materials',
      assignments: 'Assignments', exams: 'Exams',
      grading: 'Grade Work', students: 'My Students', messages: 'Messages'
    };
    setEl('teacherPageTitle', titles[page] || page);
    tRenderPage(page);
  }

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      tLoadPage(this.dataset.page);
    });
  });

  window.downloadFile = function (id, type) {
    const items = DB.get(type);
    const item = items.find(i => i.id === id);
    if (!item) { showToast('File not found.', 'error'); return; }

    // Support both storage formats: item.fileData (materials) and item.file.data (exams/assignments)
    const fileData = item.fileData || (item.file && item.file.data);
    const fileName = item.fileName || (item.file && item.file.name) || 'download';

    if (!fileData) { showToast('No file attached.', 'error'); return; }

    const link = document.createElement('a');
    link.href = fileData;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Download started!');
  };

  // Mobile sidebar
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('teacherSidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  /* ── Page renderers ──────────────────────────────────── */
  function tRenderPage(page) {
    if (page === 'dashboard')    renderDashboard();
    else if (page === 'classes') renderClasses();
    else if (page === 'materials') renderMaterials();
    else if (page === 'assignments') { renderAssignmentForm(); renderMyAssignments(); }
    else if (page === 'exams')   { renderExamForm(); renderExamsList(); }
    else if (page === 'grading') renderGrading();
    else if (page === 'students') renderStudents();
    else if (page === 'messages') renderMessages();
  }

  /* ── Dashboard ───────────────────────────────────────── */
  function renderDashboard() {
    const myAssignments = getMyAssignments();
    const pending       = myAssignments.filter(a => a.submissionStatus === 'submitted' && !a.graded);
    const exams         = getMyExams();
    const students      = DB.get('students');

    setEl('tStudentCount',   students.length);
    setEl('tAssignCount',    myAssignments.length);
    setEl('tPendingGrading', pending.length);
    setEl('tExamCount',      exams.length);

    // Grading badge
    const badge = document.getElementById('gradingBadge');
    if (badge) { badge.textContent = pending.length; badge.style.display = pending.length ? 'inline' : 'none'; }

    // Recent assignments
    const raEl = document.getElementById('tRecentAssign');
    if (raEl) {
      const recent = myAssignments.slice(-5).reverse();
      raEl.innerHTML = recent.length === 0
        ? '<div class="empty-state"><div class="empty-icon">✍️</div><p>No assignments yet</p></div>'
        : recent.map(a => `
          <div style="padding:.6rem 0;border-bottom:1px solid var(--gray-100);display:flex;justify-content:space-between;align-items:center;">
            <div style="font-size:.88rem;font-weight:500;">${escHtml(a.title)}</div>
            <small style="color:var(--gray-400);">${fmtDate(a.dueDate)}</small>
          </div>`).join('');
    }
  }

  /* ── Materials ───────────────────────────────────────── */
  function renderMaterials() {
    const el = document.getElementById('materialsList');
    if (!el) return;
    const materials = DB.get('materials').filter(m => m.teacherId === currentTeacher.id).slice().reverse();

    el.innerHTML = materials.length === 0
      ? '<div class="empty-state"><div class="empty-icon">📎</div><p>No materials uploaded yet</p></div>'
      : materials.map(m => `
        <div style="padding:.8rem 0;border-bottom:1px solid var(--gray-100);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem;">
            <div style="flex:1;">
              <div style="font-weight:600;font-size:.9rem;">${escHtml(m.title)}</div>
              <div style="font-size:.75rem;color:var(--gray-500);margin-top:.2rem;">
                📎 ${escHtml(m.fileName)} (${formatFileSize(m.fileSize)})
                ${m.subject ? ' · ' + escHtml(m.subject) : ''}
              </div>
            </div>
            <div style="display:flex;gap:.5rem;flex-shrink:0;">
              <button class="btn-outline" style="padding:.3rem .65rem;font-size:.75rem;" onclick="downloadFile('${m.id}', 'materials')">📥 Download</button>
              <button class="btn-danger" style="padding:.3rem .65rem;font-size:.75rem;" onclick="deleteMaterial('${m.id}')">✕</button>
            </div>
          </div>
        </div>`).join('');
  }

  const materialForm = document.getElementById('uploadMaterialForm');
  if (materialForm) {
    materialForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const title = document.getElementById('materialTitle').value.trim();
      const subject = document.getElementById('materialSubject').value.trim();
      const desc = document.getElementById('materialDesc').value.trim();
      const fileInput = document.getElementById('materialFile');

      if (!title || !fileInput || !fileInput.files || !fileInput.files[0]) {
        showToast('Please fill all required fields and select a file.', 'error');
        return;
      }

      const file = fileInput.files[0];
      const reader = new FileReader();
      
      reader.onload = function(event) {
        DB.push('materials', {
          id: 'MAT' + Date.now(),
          title, subject, description: desc,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          fileData: event.target.result,
          teacherId: currentTeacher.id,
          teacherName: currentTeacher.fullName || currentTeacher.username,
          createdAt: new Date().toISOString()
        });

        showToast('Material uploaded successfully!');
        materialForm.reset();
        renderMaterials();
      };
      
      reader.readAsDataURL(file);
    });
  }

  window.deleteMaterial = function (id) {
    if (!confirm('Delete this material?')) return;
    DB.set('materials', DB.get('materials').filter(m => m.id !== id));
    renderMaterials();
    showToast('Material deleted.');
  };

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /* ── Classes ─────────────────────────────────────────── */
  function renderClasses() {
    const el = document.getElementById('classesContent');
    if (!el) return;
    const classes = DB.get('classes').filter(c => c.teacherId === currentTeacher.id);

    el.innerHTML = classes.length === 0
      ? '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">📚</div><h3>No classes scheduled</h3><p>Use the button above to schedule your first class.</p></div>'
      : classes.map(c => `
        <div class="card">
          <div class="card-header">
            <div style="font-weight:700;color:var(--dark);">${escHtml(c.title)}</div>
            <div style="font-size:.78rem;color:var(--gray-500);margin-top:.2rem;">${escHtml(c.subject || '')}</div>
          </div>
          <div class="card-body">
            <p style="font-size:.85rem;"><strong>📅 Date:</strong> ${fmtDate(c.date)}</p>
            <p style="font-size:.85rem;margin-top:.4rem;"><strong>🕐 Time:</strong> ${escHtml(c.time || '—')}</p>
          </div>
          <div class="card-footer">
            <button class="btn-green" onclick="startLiveClass('${escHtml(c.title)}')">📹 Start Class</button>
            <button class="btn-danger" onclick="deleteClass('${c.id}')">Delete</button>
          </div>
        </div>`).join('');
  }

  window.startLiveClass = function (title) {
    const room = 'SkyLift-' + title.replace(/\s+/g, '-');
    showToast('Starting live class: ' + title + '...');
    setTimeout(() => window.open('https://meet.jit.si/' + encodeURIComponent(room), '_blank'), 800);
  };

  window.deleteClass = function (id) {
    if (!confirm('Delete this class?')) return;
    DB.set('classes', DB.get('classes').filter(c => c.id !== id));
    renderClasses();
    showToast('Class deleted.');
  };

  // Schedule class form
  const scheduleForm = document.getElementById('scheduleClassForm');
  if (scheduleForm) {
    scheduleForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const title   = document.getElementById('classTitle').value.trim();
      const subject = document.getElementById('classSubject').value.trim();
      const date    = document.getElementById('classDate').value;
      const time    = document.getElementById('classTime').value;

      if (!title || !date || !time) { showToast('Please fill all required fields.', 'error'); return; }

      DB.push('classes', {
        id:          'CLS' + Date.now(),
        title, subject, date, time,
        teacherId:   currentTeacher.id,
        teacherName: currentTeacher.fullName || currentTeacher.username,
        createdAt:   new Date().toISOString()
      });

      showToast('Class scheduled!');
      scheduleForm.reset();
      document.getElementById('scheduleClassSection').style.display = 'none';
      renderClasses();
    });
  }

  /* ── Assignments ─────────────────────────────────────── */
  function getMyAssignments() {
    return DB.get('assignments').filter(a => a.teacherId === currentTeacher.id);
  }

  function renderAssignmentForm() { /* form is static in HTML */ }

  function renderMyAssignments() {
    const el = document.getElementById('myAssignmentsList');
    if (!el) return;
    const data = getMyAssignments().slice().reverse();

    el.innerHTML = data.length === 0
      ? '<div class="empty-state"><div class="empty-icon">✍️</div><p>No assignments yet</p></div>'
      : data.map(a => `
        <div style="padding:.8rem 0;border-bottom:1px solid var(--gray-100);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem;">
            <div>
              <div style="font-weight:600;font-size:.9rem;">${escHtml(a.title)}</div>
              <div style="font-size:.75rem;color:var(--gray-500);">Due: ${fmtDate(a.dueDate)}</div>
            </div>
            <button class="btn-danger" style="padding:.3rem .65rem;font-size:.75rem;" onclick="deleteAssignment('${a.id}')">✕</button>
          </div>
        </div>`).join('');
  }

  const assignForm = document.getElementById('createAssignmentForm');
  if (assignForm) {
    assignForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const title   = document.getElementById('assignTitle').value.trim();
      const desc    = document.getElementById('assignDesc').value.trim();
      const subject = document.getElementById('assignSubject').value.trim();
      const due     = document.getElementById('assignDue').value;
      const fileInput = document.getElementById('assignFile');

      if (!title || !desc || !due) { showToast('Please fill all required fields.', 'error'); return; }

      const students = DB.get('students');
      const subjects = subject ? [subject] : currentTeacher.subject ? [currentTeacher.subject] : [];

      // Handle file upload
      let fileData = null;
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        
        reader.onload = function(event) {
          fileData = {
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target.result
          };
          
          saveAssignment(title, desc, subject, subjects, due, fileData);
        };
        
        reader.readAsDataURL(file);
      } else {
        saveAssignment(title, desc, subject, subjects, due, null);
      }
    });
  }

  function saveAssignment(title, desc, subject, subjects, due, fileData) {
    DB.push('assignments', {
      id:          'ASN' + Date.now(),
      title, description: desc, subject, subjects, dueDate: due,
      teacherId:   currentTeacher.id,
      teacherName: currentTeacher.fullName || currentTeacher.username,
      submissionStatus: null,
      graded: false,
      file: fileData,
      createdAt:   new Date().toISOString()
    });

    showToast('Assignment created and posted to students!');
    document.getElementById('createAssignmentForm').reset();
    renderMyAssignments();
    renderDashboard();
  }

  window.deleteAssignment = function (id) {
    if (!confirm('Delete this assignment?')) return;
    DB.set('assignments', DB.get('assignments').filter(a => a.id !== id));
    renderMyAssignments();
    renderDashboard();
    showToast('Assignment deleted.');
  };

  /* ── Exams ───────────────────────────────────────────── */
  function getMyExams() {
    return DB.get('exams').filter(ex => ex.teacherId === currentTeacher.id);
  }

  function renderExamForm() { /* form is static in HTML */ }

  function renderExamsList() {
    const el = document.getElementById('examsList');
    if (!el) return;
    const data = getMyExams().slice().reverse();

    el.innerHTML = data.length === 0
      ? '<div class="empty-state"><div class="empty-icon">📝</div><p>No exams created yet</p></div>'
      : data.map(ex => `
        <div style="padding:.8rem 0;border-bottom:1px solid var(--gray-100);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem;">
            <div style="flex:1;">
              <div style="font-weight:600;font-size:.9rem;">${escHtml(ex.title)}</div>
              <div style="font-size:.75rem;color:var(--gray-500);">
                📅 ${fmtDate(ex.date)} · ${ex.duration || '?'} mins · ${ex.marks || '?'} marks
                ${ex.file ? `<br>📎 ${escHtml(ex.file.name)} (${formatFileSize(ex.file.size)})` : ''}
              </div>
            </div>
            <div style="display:flex;gap:.5rem;flex-shrink:0;">
              ${ex.file ? `<button class="btn-outline" style="padding:.3rem .65rem;font-size:.75rem;" onclick="downloadFile('${ex.id}', 'exams')">📥</button>` : ''}
              <button class="btn-danger" style="padding:.3rem .65rem;font-size:.75rem;" onclick="deleteExam('${ex.id}')">✕</button>
            </div>
          </div>
        </div>`).join('');
  }

  const examForm = document.getElementById('createExamForm');
  if (examForm) {
    examForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const title   = document.getElementById('examTitle').value.trim();
      const subject = document.getElementById('examSubject').value.trim();
      const date    = document.getElementById('examDate').value;
      const dur     = document.getElementById('examDuration').value;
      const marks   = document.getElementById('examMarks').value;
      const instr   = document.getElementById('examInstructions').value.trim();
      const fileInput = document.getElementById('examFile');

      if (!title || !date) { showToast('Please fill all required fields.', 'error'); return; }

      // Handle file upload
      let fileData = null;
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        
        reader.onload = function(event) {
          fileData = {
            name: file.name,
            type: file.type,
            size: file.size,
            data: event.target.result
          };
          
          saveExam(title, subject, date, dur, marks, instr, fileData);
        };
        
        reader.readAsDataURL(file);
      } else {
        saveExam(title, subject, date, dur, marks, instr, null);
      }
    });
  }

  function saveExam(title, subject, date, dur, marks, instr, fileData) {
    DB.push('exams', {
      id:           'EXM' + Date.now(),
      title, subject, date, duration: dur, marks, instructions: instr,
      teacherId:    currentTeacher.id,
      teacherName:  currentTeacher.fullName || currentTeacher.username,
      file: fileData,
      createdAt:    new Date().toISOString()
    });

    showToast('Exam created!');
    document.getElementById('createExamForm').reset();
    renderExamsList();
    renderDashboard();
  }

  window.deleteExam = function (id) {
    if (!confirm('Delete this exam?')) return;
    DB.set('exams', DB.get('exams').filter(e => e.id !== id));
    renderExamsList();
    renderDashboard();
    showToast('Exam deleted.');
  };

  /* ── Grading ─────────────────────────────────────────── */
  function renderGrading() {
    const el = document.getElementById('gradingContent');
    if (!el) return;

    const submissions = DB.get('assignments').filter(a =>
      a.teacherId === currentTeacher.id && a.submissionStatus === 'submitted'
    );

    if (!submissions.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">🎯</div><h3>No submissions to grade</h3><p>Student assignment submissions will appear here.</p></div>';
      return;
    }

    el.innerHTML = submissions.map(a => {
      const student = DB.get('students').find(s => s.id === a.studentId);
      return `
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-header d-flex justify-between">
            <div>
              <strong>${escHtml(a.title)}</strong>
              <div style="font-size:.78rem;color:var(--gray-500);margin-top:.2rem;">
                By: ${escHtml(student ? student.fullName : 'Unknown')} · Submitted ${fmtDate(a.submittedAt)}
              </div>
            </div>
            ${a.graded ? '<span class="badge badge-green">Graded</span>' : '<span class="badge badge-yellow">Needs Grading</span>'}
          </div>
          <div class="card-body">
            <p style="font-size:.88rem;color:var(--gray-700);">${escHtml(a.studentAnswer || '—')}</p>
            ${a.submissionFile ? `
              <div style="margin-top:.75rem;padding:.75rem;background:var(--green-50);border-radius:var(--radius-sm);border:1px solid var(--green-100);">
                <p style="font-size:.82rem;color:var(--gray-700);margin-bottom:.5rem;">📎 Student uploaded file:</p>
                <p style="font-size:.78rem;color:var(--gray-500);">${escHtml(a.submissionFile.name)} (${formatFileSize(a.submissionFile.size)})</p>
                <button class="btn-outline" onclick="downloadStudentFile('${a.id}')" style="margin-top:.5rem;padding:.4rem .8rem;font-size:.8rem;">📥 Download Student Work</button>
              </div>
            ` : ''}
          </div>
          ${!a.graded ? `
            <div class="card-footer" style="flex-wrap:wrap;gap:.75rem;">
              <input type="number" id="score_${a.id}" placeholder="Score (0-100)" min="0" max="100" style="padding:.5rem;border:1.5px solid var(--gray-200);border-radius:var(--radius-sm);width:130px;font-size:.85rem;">
              <input type="text"   id="feedback_${a.id}" placeholder="Feedback for student..." style="flex:1;padding:.5rem;border:1.5px solid var(--gray-200);border-radius:var(--radius-sm);font-size:.85rem;min-width:160px;">
              <button class="btn-green" onclick="submitGrade('${a.id}', '${a.studentId}', '${escHtml(a.title)}', '${escHtml(a.subject || '')}')">Submit Grade</button>
            </div>` : `<div class="card-footer"><span style="color:var(--gray-500);font-size:.85rem;">Score: <strong style="color:var(--primary);">${a.score}%</strong> · ${escHtml(a.feedback || '')}</span></div>`}
        </div>`;
    }).join('');
  }

  window.downloadStudentFile = function (assignId) {
    const assignments = DB.get('assignments');
    const assign = assignments.find(a => a.id === assignId);
    if (!assign || !assign.submissionFile) {
      showToast('File not found.', 'error');
      return;
    }

    const link = document.createElement('a');
    link.href = assign.submissionFile.data;
    link.download = assign.submissionFile.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Download started!');
  };

  window.submitGrade = function (assignId, studentId, title, subject) {
    const scoreEl    = document.getElementById('score_' + assignId);
    const feedbackEl = document.getElementById('feedback_' + assignId);
    const score      = parseFloat(scoreEl?.value);

    if (isNaN(score) || score < 0 || score > 100) { showToast('Please enter a score between 0 and 100.', 'error'); return; }

    // Update assignment
    const assignments = DB.get('assignments');
    const idx = assignments.findIndex(a => a.id === assignId);
    if (idx === -1) return;
    assignments[idx].graded   = true;
    assignments[idx].score    = score;
    assignments[idx].feedback = feedbackEl?.value.trim() || '';
    DB.set('assignments', assignments);

    // Add grade record
    DB.push('grades', {
      id:        'GRD' + Date.now(),
      studentId, title, subject, score,
      feedback:  feedbackEl?.value.trim() || '',
      teacherId: currentTeacher.id,
      gradedAt:  new Date().toISOString()
    });

    showToast('Grade submitted for ' + title + '!');
    renderGrading();
    renderDashboard();
  };

  /* ── Students ─────────────────────────────────────────── */
  function renderStudents() {
    const el = document.getElementById('tStudentsList');
    if (!el) return;
    const allStudents = DB.get('students');
    // enrolledStudents: stored per teacher+subject key
    const enrollKey = 'enrolled_' + currentTeacher.id;
    const enrolled = DB.get(enrollKey) || [];

    if (!allStudents.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><h3>No students yet</h3><p>Students will appear here once admin creates their accounts.</p></div>';
      return;
    }

    el.innerHTML = `
      <div style="margin-bottom:1.25rem;padding:1rem;background:var(--green-50);border-radius:var(--radius-xl);border:1.5px solid var(--primary);">
        <p style="font-size:.88rem;color:var(--gray-700);margin-bottom:.5rem;">
          <strong>Subject: ${escHtml(currentTeacher.subject || 'Your Subject')}</strong> — Select which students are enrolled in your subject. Only selected students will see your scheduled classes and exams.
        </p>
        <button class="btn-green" style="font-size:.8rem;padding:.4rem .9rem;" onclick="saveEnrollment()">💾 Save Enrollment</button>
      </div>
      <div class="table-wrapper"><table class="data-table">
        <thead><tr><th>Enrolled</th><th>Name</th><th>Username</th><th>Submissions</th></tr></thead>
        <tbody>` +
      allStudents.map(s => {
        const isEnrolled = enrolled.includes(s.id);
        const count = (DB.get('assignments') || []).filter(a => a.studentId === s.id && a.submissionStatus === 'submitted').length;
        return `<tr>
          <td style="text-align:center;">
            <input type="checkbox" id="enr_${s.id}" value="${s.id}" ${isEnrolled ? 'checked' : ''}
              style="width:1.1rem;height:1.1rem;accent-color:var(--primary);cursor:pointer;">
          </td>
          <td><label for="enr_${s.id}" style="cursor:pointer;">${escHtml(s.fullName)}</label></td>
          <td>${escHtml(s.username)}</td>
          <td>${count} submitted</td>
        </tr>`;
      }).join('') +
      `</tbody></table></div>`;
  }

  window.saveEnrollment = function () {
    const enrollKey = 'enrolled_' + currentTeacher.id;
    const checked = Array.from(document.querySelectorAll('input[id^="enr_"]:checked')).map(c => c.value);
    DB.set(enrollKey, checked);
    showToast(`✅ Enrollment saved! ${checked.length} student(s) enrolled in ${currentTeacher.subject || 'your subject'}.`);
  };

  /* ── Messages ─────────────────────────────────────────── */
  let selectedStudentId = null;

  function renderMessages() {
    const sel = document.getElementById('studentSelector');
    if (sel) {
      const students = DB.get('students');
      sel.innerHTML = '<option value="">Select a student...</option>' +
        students.map(s => `<option value="${s.id}">${escHtml(s.fullName || s.username)}</option>`).join('');

      sel.addEventListener('change', function () {
        selectedStudentId = this.value || null;
        renderConversation();
      });
    }
  }

  function renderConversation() {
    const area = document.getElementById('teacherMessagesArea');
    if (!area) return;

    if (!selectedStudentId) {
      area.innerHTML = '<div class="empty-state" style="padding:2rem;"><div class="empty-icon">💬</div><p>Select a student to view conversation</p></div>';
      return;
    }

    const msgs = DB.get('messages').filter(m => m.studentId === selectedStudentId);

    if (!msgs.length) {
      area.innerHTML = '<div class="empty-state" style="padding:2rem;"><div class="empty-icon">💬</div><p>No messages from this student yet</p></div>';
      return;
    }

    area.innerHTML = msgs.map(m => {
      const isTeacher = m.from !== m.studentId && m.from !== (DB.get('students').find(s => s.id === m.studentId) || {}).username;
      return `<div class="message-bubble ${isTeacher ? 'sent' : 'received'}">
        ${!isTeacher ? '<strong style="display:block;font-size:.72rem;opacity:.7;margin-bottom:.25rem;">Student</strong>' : ''}
        ${escHtml(m.text)}
        <div class="msg-time">${fmtDate(m.at)}</div>
      </div>`;
    }).join('');

    area.scrollTop = area.scrollHeight;
  }

  const teacherSendBtn  = document.getElementById('teacherSendBtn');
  const teacherMsgInput = document.getElementById('teacherMsgInput');

  if (teacherSendBtn && teacherMsgInput) {
    function sendTeacherMsg() {
      if (!selectedStudentId) { showToast('Please select a student first.', 'error'); return; }
      const text = teacherMsgInput.value.trim();
      if (!text) return;

      DB.push('messages', {
        id:        'MSG' + Date.now(),
        studentId: selectedStudentId,
        from:      currentTeacher.username,
        to:        selectedStudentId,
        text, at:  new Date().toISOString()
      });

      teacherMsgInput.value = '';
      renderConversation();
    }

    teacherSendBtn.addEventListener('click', sendTeacherMsg);
    teacherMsgInput.addEventListener('keypress', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendTeacherMsg(); }
    });
  }

});
