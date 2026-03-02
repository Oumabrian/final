// SkyLift — Student Portal JavaScript v3.0

document.addEventListener('DOMContentLoaded', function () {

  /* ── Helpers ─────────────────────────────────────────── */
  const DB = {
    get:  key => { try { return JSON.parse(localStorage.getItem('skylift_' + key) || '[]'); } catch(e) { return []; } },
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

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function formatFileSize(bytes) {
    if (!bytes) return '?';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  /* ── Auth ────────────────────────────────────────────── */
  const loginScreen = document.getElementById('loginScreen');
  const dashboard   = document.getElementById('studentDashboard');
  const loginForm   = document.getElementById('loginForm');
  const logoutBtn   = document.getElementById('logoutBtn');

  let currentStudent = null;
  try { currentStudent = JSON.parse(sessionStorage.getItem('skyStudent') || 'null'); } catch(e) {}

  if (currentStudent) showDashboard(currentStudent);

  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const u = document.getElementById('loginUsername').value.trim().toLowerCase();
      const p = document.getElementById('loginPassword').value.trim();
      const errEl = document.getElementById('loginError');

      const students = DB.get('students');
      const student  = students.find(s => s.username.toLowerCase() === u && s.password === p);

      if (student) {
        sessionStorage.setItem('skyStudent', JSON.stringify(student));
        currentStudent = student;
        if (errEl) errEl.style.display = 'none';
        showDashboard(student);
      } else {
        if (errEl) {
          errEl.style.display = 'block';
          errEl.textContent = '❌ Invalid username or password. Please contact your admin.';
        }
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      sessionStorage.removeItem('skyStudent');
      location.reload();
    });
  }

  function showDashboard(student) {
    if (loginScreen) loginScreen.style.display = 'none';
    if (dashboard)   dashboard.style.display   = 'flex';
    const initials = (student.fullName || student.username)
      .split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    setEl('userName', student.fullName || student.username);
    setEl('sidebarStudentName', student.fullName || student.username);
    setEl('sidebarStudentGrade', student.gradeLevel || 'Student');
    const avEl = document.getElementById('studentAvatarLetter');
    if (avEl) avEl.textContent = initials;
    loadPage('dashboard');
  }

  /* ── Navigation ──────────────────────────────────────── */
  function loadPage(page) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navEl = document.querySelector('.nav-item[data-page="' + page + '"]');
    if (navEl) navEl.classList.add('active');
    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) pageEl.style.display = 'block';
    const titles = {
      dashboard: 'My Dashboard', classes: 'My Classes', materials: 'Class Materials',
      assignments: 'Assignments', grades: 'My Grades',
      messages: 'Messages', announcements: 'Announcements', profile: 'My Profile'
    };
    setEl('pageTitle', titles[page] || page);
    renderPage(page);
  }

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      loadPage(this.dataset.page);
    });
  });

  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar       = document.getElementById('studentSidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  /* ── Page Router ─────────────────────────────────────── */
  function renderPage(page) {
    if      (page === 'dashboard')     renderDashboard();
    else if (page === 'classes')       renderClasses();
    else if (page === 'materials')     renderMaterials();
    else if (page === 'assignments')   renderAssignments();
    else if (page === 'grades')        renderGrades();
    else if (page === 'messages')      renderMessages();
    else if (page === 'announcements') renderAnnouncements();
    else if (page === 'profile')       renderProfile();
  }

  /* ── Enrollment helper ───────────────────────────────── */
  function getEnrolledTeachers() {
    const teachers = DB.get('teachers') || [];
    return teachers.filter(t => {
      const enrolled = DB.get('enrolled_' + t.id) || [];
      return enrolled.includes(currentStudent.id);
    });
  }

  /* ── Dashboard ───────────────────────────────────────── */
  function renderDashboard() {
    const enrolledTeachers = getEnrolledTeachers();
    const assignments = getMyAssignments();
    const pending     = assignments.filter(a => a.submissionStatus !== 'submitted');
    const messages    = getMyMessages();
    const grades      = getMyGrades();
    const avgGrade    = calcAvg(grades);

    setEl('classCount',   enrolledTeachers.length);
    setEl('pendingCount', pending.length);
    setEl('avgGrade',     avgGrade !== null ? avgGrade + '%' : '—');
    setEl('msgCount',     messages.filter(m => m.from !== currentStudent.username).length);

    const badge = document.getElementById('assignBadge');
    if (badge) { badge.textContent = pending.length; badge.style.display = pending.length ? 'inline' : 'none'; }

    const icons = { Mathematics:'📐', Sciences:'🔬', English:'📚', Languages:'🗣️', Humanities:'🌍', 'Business Studies':'💼', 'Computer Studies':'💻', 'ICT & Computer Science':'💻', 'Creative Arts':'🎨' };

    const subEl = document.getElementById('subjectsList');
    if (subEl) {
      subEl.innerHTML = !enrolledTeachers.length
        ? '<div class="empty-state"><div class="empty-icon">📚</div><p>No subjects assigned yet. Contact your teacher or admin.</p></div>'
        : enrolledTeachers.map(t => {
            const s = t.subject || 'Subject';
            return '<div style="display:flex;align-items:center;gap:.75rem;padding:.6rem 0;border-bottom:1px solid var(--gray-100);">' +
              '<span style="font-size:1.4rem;">' + (icons[s] || '📖') + '</span>' +
              '<div><span style="font-weight:500;font-size:.9rem;">' + escHtml(s) + '</span>' +
              '<span style="font-size:.75rem;color:var(--gray-500);display:block;">Teacher: ' + escHtml(t.fullName || t.username) + '</span></div></div>';
          }).join('');
    }

    const raEl = document.getElementById('recentAssignments');
    if (raEl) {
      const recent = assignments.slice(-4).reverse();
      raEl.innerHTML = !recent.length
        ? '<div class="empty-state"><div class="empty-icon">✍️</div><p>No assignments yet</p></div>'
        : recent.map(a =>
            '<div style="padding:.6rem 0;border-bottom:1px solid var(--gray-100);display:flex;justify-content:space-between;align-items:center;">' +
            '<div><div style="font-size:.88rem;font-weight:500;">' + escHtml(a.title) + '</div>' +
            '<div style="font-size:.75rem;color:var(--gray-500);">Due: ' + fmtDate(a.dueDate) + '</div></div>' +
            '<span class="badge ' + (a.submissionStatus === 'submitted' ? 'badge-green' : 'badge-yellow') + '">' +
            (a.submissionStatus === 'submitted' ? 'Done' : 'Pending') + '</span></div>'
          ).join('');
    }

    const annEl = document.getElementById('dashAnnouncements');
    if (annEl) {
      const anns = (DB.get('announcements') || []).filter(a => a.target === 'all' || a.target === 'students').slice(-3).reverse();
      annEl.innerHTML = !anns.length
        ? '<div class="empty-state"><div class="empty-icon">📢</div><p>No announcements</p></div>'
        : anns.map(a =>
            '<div style="padding:.8rem 0;border-bottom:1px solid var(--gray-100);">' +
            '<div style="font-weight:600;font-size:.9rem;margin-bottom:.2rem;">' + escHtml(a.title) + '</div>' +
            '<div style="font-size:.84rem;color:var(--gray-500);">' + escHtml(a.message) + '</div>' +
            '<div style="font-size:.72rem;color:var(--gray-400);margin-top:.25rem;">' + fmtDate(a.createdAt) + '</div></div>'
          ).join('');
    }
  }

  /* ── Classes ─────────────────────────────────────────── */
  function renderClasses() {
    const el = document.getElementById('classesContent');
    if (!el) return;
    const enrolledTeachers = getEnrolledTeachers();
    const dbClasses = DB.get('classes') || [];
    const icons = { Mathematics:'📐', Sciences:'🔬', English:'📚', Languages:'🗣️', Humanities:'🌍', 'Business Studies':'💼', 'Computer Studies':'💻', 'ICT & Computer Science':'💻', 'Creative Arts':'🎨' };

    if (!enrolledTeachers.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">📚</div><h3>No classes yet</h3><p>You haven\'t been enrolled in any subjects yet. Contact your teacher or admin.</p></div>';
      return;
    }

    el.innerHTML = enrolledTeachers.map(t => {
      const subj = t.subject || 'Subject';
      const upcoming = dbClasses.filter(c => c.teacherId === t.id);
      return '<div class="card">' +
        '<div class="card-header"><div style="display:flex;align-items:center;gap:.75rem;">' +
        '<span style="font-size:1.8rem;">' + (icons[subj] || '📖') + '</span>' +
        '<div><div style="font-weight:700;">' + escHtml(subj) + '</div>' +
        '<div style="font-size:.75rem;color:var(--gray-500);">Teacher: ' + escHtml(t.fullName || t.username) + '</div></div></div></div>' +
        '<div class="card-body">' +
        (upcoming.length
          ? upcoming.map(c => '<p style="font-size:.84rem;margin-bottom:.4rem;">📅 <strong>' + escHtml(c.title) + '</strong> — ' + fmtDate(c.date) + (c.time ? ' at ' + escHtml(c.time) : '') + '</p>').join('')
          : '<p style="font-size:.84rem;color:var(--gray-500);">No upcoming classes scheduled.</p>') +
        '</div><div class="card-footer">' +
        '<button class="btn-green" onclick="joinLiveClass(\'' + escHtml(subj).replace(/'/g, "\\'") + '\')">📹 Join Live Class</button>' +
        '<span style="font-size:.78rem;color:var(--gray-400);">Via Jitsi Meet</span></div></div>';
    }).join('');
  }

  window.joinLiveClass = function (subject) {
    const room = 'SkyLift-' + subject.replace(/\s+/g, '-') + '-' + currentStudent.id;
    showToast('Opening live class for ' + subject + '...');
    setTimeout(() => window.open('https://meet.jit.si/' + encodeURIComponent(room), '_blank'), 800);
  };

  /* ── Materials ────────────────────────────────────────── */
  function renderMaterials() {
    const el = document.getElementById('studentMaterialsList');
    if (!el) return;
    const enrolledTeachers = getEnrolledTeachers();
    const teacherIds = enrolledTeachers.map(t => t.id);
    const materials = (DB.get('materials') || [])
      .filter(m => !m.teacherId || teacherIds.includes(m.teacherId))
      .slice().reverse();

    if (!materials.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">📎</div><h3>No materials yet</h3><p>Your teachers haven\'t uploaded any materials yet.</p></div>';
      return;
    }

    el.innerHTML = materials.map(m => {
      const fname = m.fileName || (m.file && m.file.name) || 'File';
      const fsize = m.fileSize || (m.file && m.file.size) || 0;
      return '<div class="card" style="margin-bottom:1rem;">' +
        '<div class="card-header"><strong>' + escHtml(m.title) + '</strong>' +
        (m.subject ? '<span class="badge badge-blue" style="margin-left:.5rem;">' + escHtml(m.subject) + '</span>' : '') +
        '</div><div class="card-body">' +
        (m.description ? '<p style="font-size:.88rem;color:var(--gray-700);margin-bottom:.75rem;">' + escHtml(m.description) + '</p>' : '') +
        '<p style="font-size:.8rem;color:var(--gray-500);">📎 ' + escHtml(fname) + ' (' + formatFileSize(fsize) + ')<br>' +
        '👨‍🏫 By: ' + escHtml(m.teacherName || '—') + ' · ' + fmtDate(m.createdAt) + '</p></div>' +
        '<div class="card-footer"><button class="btn-green" onclick="downloadFile(\'' + m.id + '\', \'materials\')">📥 Download Material</button></div></div>';
    }).join('');
  }

  window.downloadFile = function (id, type) {
    const items = DB.get(type) || [];
    const item = items.find(i => i.id === id);
    if (!item) { showToast('File not found.', 'error'); return; }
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

  /* ── Assignments ─────────────────────────────────────── */
  function getMyAssignments() {
    const enrolledTeachers = getEnrolledTeachers();
    const teacherIds = enrolledTeachers.map(t => t.id);
    return (DB.get('assignments') || []).filter(a =>
      !a.teacherId || teacherIds.includes(a.teacherId)
    );
  }

  function renderAssignments() {
    const el = document.getElementById('assignmentsContent');
    if (!el) return;
    const assignments = getMyAssignments();

    if (!assignments.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">✍️</div><h3>No assignments yet</h3><p>Your teachers haven\'t posted assignments yet.</p></div>';
      return;
    }

    el.innerHTML = assignments.map(a => {
      const submitted = a.submissionStatus === 'submitted';
      return '<div class="card" style="margin-bottom:1rem;">' +
        '<div class="card-header d-flex justify-between"><strong>' + escHtml(a.title) + '</strong>' +
        '<span class="badge ' + (submitted ? 'badge-green' : 'badge-yellow') + '">' + (submitted ? 'Submitted' : 'Pending') + '</span></div>' +
        '<div class="card-body"><p style="font-size:.88rem;color:var(--gray-700);margin-bottom:.75rem;">' + escHtml(a.description || 'No description provided.') + '</p>' +
        '<p style="font-size:.8rem;color:var(--gray-500);">📅 Due: <strong>' + fmtDate(a.dueDate) + '</strong></p>' +
        (a.file ? '<p style="font-size:.8rem;color:var(--gray-500);margin-top:.5rem;">📎 Attachment: ' + escHtml(a.file.name) + ' (' + formatFileSize(a.file.size) + ')</p>' : '') +
        '</div><div class="card-footer" style="flex-direction:column;align-items:stretch;gap:.75rem;">' +
        (a.file ? '<button class="btn-outline" onclick="downloadFile(\'' + a.id + '\', \'assignments\')" style="width:100%;">📥 Download Assignment Sheet</button>' : '') +
        (submitted
          ? '<div style="color:var(--gray-500);font-size:.85rem;padding:.75rem;background:var(--green-50);border-radius:var(--radius-sm);text-align:center;">✅ Submitted — awaiting grade</div>'
          : '<textarea id="ans_' + a.id + '" rows="2" placeholder="Type your answer here..." style="width:100%;padding:.5rem;border:1.5px solid var(--gray-200);border-radius:var(--radius-sm);font-size:.85rem;resize:vertical;box-sizing:border-box;"></textarea>' +
            '<input type="file" id="file_' + a.id + '" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="padding:.5rem;border:1.5px solid var(--gray-200);border-radius:var(--radius-sm);font-size:.85rem;width:100%;box-sizing:border-box;">' +
            '<button class="btn-green" onclick="submitAssignment(\'' + a.id + '\')" style="width:100%;">Submit Assignment</button>') +
        '</div></div>';
    }).join('');
  }

  window.submitAssignment = function (id) {
    const ans = document.getElementById('ans_' + id);
    const fileInput = document.getElementById('file_' + id);
    const hasText = ans && ans.value.trim();
    const hasFile = fileInput && fileInput.files && fileInput.files[0];

    if (!hasText && !hasFile) {
      showToast('Please write your answer or upload a file before submitting.', 'error');
      return;
    }

    const assignments = DB.get('assignments');
    const idx = assignments.findIndex(a => a.id === id);
    if (idx === -1) return;

    function save(submissionFile) {
      assignments[idx].submissionStatus = 'submitted';
      assignments[idx].studentAnswer    = ans ? ans.value.trim() : '';
      assignments[idx].studentId        = currentStudent.id;
      assignments[idx].submittedAt      = new Date().toISOString();
      if (submissionFile) assignments[idx].submissionFile = submissionFile;
      DB.set('assignments', assignments);
      showToast('Assignment submitted successfully!');
      renderAssignments();
      renderDashboard();
    }

    if (hasFile) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = e => save({ name: file.name, type: file.type, size: file.size, data: e.target.result });
      reader.readAsDataURL(file);
    } else {
      save(null);
    }
  };

  /* ── Grades ──────────────────────────────────────────── */
  function getMyGrades() {
    return (DB.get('grades') || []).filter(g => g.studentId === currentStudent.id);
  }

  function calcAvg(grades) {
    if (!grades.length) return null;
    return Math.round(grades.reduce((sum, g) => sum + (parseFloat(g.score) || 0), 0) / grades.length);
  }

  function renderGrades() {
    const el = document.getElementById('gradesContent');
    if (!el) return;
    const grades = getMyGrades();
    const avg = calcAvg(grades);
    let html = '';

    if (avg !== null) {
      html += '<div style="text-align:center;padding:1.5rem;background:var(--green-50);border-radius:var(--radius-lg);margin-bottom:1.5rem;">' +
        '<div style="font-size:2.5rem;font-weight:700;color:var(--primary);">' + avg + '%</div>' +
        '<div style="color:var(--gray-500);font-size:.9rem;">Overall Average</div>' +
        '<div class="progress" style="margin-top:1rem;"><div class="progress-bar" style="width:' + avg + '%"></div></div></div>';
    }

    if (!grades.length) {
      html += '<div class="empty-state"><div class="empty-icon">🎯</div><h3>No grades yet</h3><p>Your graded work will appear here.</p></div>';
    } else {
      html += '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
        '<th>Assignment</th><th>Subject</th><th>Score</th><th>Grade</th><th>Date</th><th>Feedback</th></tr></thead><tbody>' +
        grades.map(g => {
          const score  = parseFloat(g.score) || 0;
          const letter = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'E';
          const cls    = score >= 65 ? 'badge-green' : score >= 35 ? 'badge-yellow' : 'badge-red';
          return '<tr><td>' + escHtml(g.title) + '</td><td>' + escHtml(g.subject || '—') + '</td>' +
            '<td><strong>' + g.score + '%</strong></td>' +
            '<td><span class="badge ' + cls + '">' + letter + '</span></td>' +
            '<td>' + fmtDate(g.gradedAt) + '</td>' +
            '<td style="font-size:.82rem;color:var(--gray-500);">' + escHtml(g.feedback || '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    el.innerHTML = html;
  }

  /* ── Messages ─────────────────────────────────────────── */
  function getMyMessages() {
    return (DB.get('messages') || []).filter(m =>
      m.studentId === currentStudent.id || m.to === currentStudent.id
    );
  }

  function renderMessages() {
    const area = document.getElementById('messagesArea');
    if (!area) return;
    const msgs = getMyMessages();

    if (!msgs.length) {
      area.innerHTML = '<div class="empty-state" style="padding:2rem;"><div class="empty-icon">💬</div><p>No messages yet. Say hello to your teacher!</p></div>';
      return;
    }

    area.innerHTML = msgs.map(m => {
      const isMine = m.from === currentStudent.username;
      return '<div class="message-bubble ' + (isMine ? 'sent' : 'received') + '">' +
        (!isMine ? '<strong style="display:block;font-size:.72rem;opacity:.7;margin-bottom:.25rem;">Teacher</strong>' : '') +
        escHtml(m.text) + '<div class="msg-time">' + fmtDate(m.at) + '</div></div>';
    }).join('');

    area.scrollTop = area.scrollHeight;
  }

  const sendBtn  = document.getElementById('sendMsgBtn');
  const msgInput = document.getElementById('msgInput');

  if (sendBtn && msgInput) {
    function sendMsg() {
      const text = msgInput.value.trim();
      if (!text) return;
      DB.push('messages', {
        id: 'MSG' + Date.now(), studentId: currentStudent.id,
        from: currentStudent.username, to: 'teacher',
        text, at: new Date().toISOString()
      });
      msgInput.value = '';
      renderMessages();
    }
    sendBtn.addEventListener('click', sendMsg);
    msgInput.addEventListener('keypress', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } });
  }

  /* ── Announcements ────────────────────────────────────── */
  function renderAnnouncements() {
    const el = document.getElementById('announcementsContent');
    if (!el) return;
    const anns = (DB.get('announcements') || [])
      .filter(a => a.target === 'all' || a.target === 'students').slice().reverse();

    el.innerHTML = !anns.length
      ? '<div class="empty-state"><div class="empty-icon">📢</div><h3>No announcements</h3><p>Admin announcements will appear here.</p></div>'
      : anns.map(a =>
          '<div style="padding:1.25rem;border:1px solid var(--gray-200);border-radius:var(--radius-md);margin-bottom:1rem;background:var(--green-50);">' +
          '<div style="font-weight:700;font-size:.95rem;margin-bottom:.4rem;">📢 ' + escHtml(a.title) + '</div>' +
          '<p style="font-size:.88rem;color:var(--gray-700);">' + escHtml(a.message) + '</p>' +
          '<div style="font-size:.75rem;color:var(--gray-400);margin-top:.75rem;">' + fmtDate(a.createdAt) + '</div></div>'
        ).join('');
  }

  /* ── Profile ──────────────────────────────────────────── */
  function renderProfile() {
    const el = document.getElementById('profileContent');
    if (!el) return;
    const s = currentStudent;
    const initials = (s.fullName || s.username).split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    const enrolledTeachers = getEnrolledTeachers();

    el.innerHTML =
      '<div style="display:grid;grid-template-columns:auto 1fr;gap:2rem;align-items:start;">' +
      '<div style="text-align:center;">' +
      '<div style="width:90px;height:90px;border-radius:50%;background:var(--gradient-brand);display:grid;place-items:center;color:white;font-size:2rem;font-weight:700;margin:0 auto 1rem;">' + initials + '</div>' +
      '<div style="font-weight:700;">' + escHtml(s.fullName || s.username) + '</div>' +
      '<div class="badge badge-green" style="margin-top:.4rem;">Active Student</div></div>' +
      '<div><div style="display:grid;gap:.75rem;font-size:.9rem;">' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Student ID</strong>' + escHtml(s.id || '—') + '</div>' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Username</strong>' + escHtml(s.username) + '</div>' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Email</strong>' + escHtml(s.email || '—') + '</div>' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Phone</strong>' + escHtml(s.phone || '—') + '</div>' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Enrolled Subjects</strong>' +
      (enrolledTeachers.length
        ? enrolledTeachers.map(t => '<span class="badge badge-blue" style="margin:.1rem">' + escHtml(t.subject || 'Subject') + '</span>').join('')
        : '—') + '</div>' +
      '<div><strong style="color:var(--gray-500);display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;">Member Since</strong>' + fmtDate(s.createdAt) + '</div>' +
      '</div></div></div>';
  }

});
