// SkyLift — Admin Portal JavaScript v2.0

document.addEventListener('DOMContentLoaded', function () {

  /* ── Helpers ─────────────────────────────────────────── */
  const KEYS = {
    inquiries:     'skylift_inquiries',
    students:      'skylift_students',
    teachers:      'skylift_teachers',
    announcements: 'skylift_announcements',
    classes:       'skylift_classes',
  };

  const DB = {
    get:  key => JSON.parse(localStorage.getItem(KEYS[key]) || '[]'),
    set:  (key, val) => localStorage.setItem(KEYS[key], JSON.stringify(val)),
    push: (key, item) => { const arr = DB.get(key); arr.push(item); DB.set(key, arr); },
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

  /* ── Admin credentials ───────────────────────────────── */
  const ADMIN = { username: 'admin', password: 'admin123' };

  /* ── Auth ────────────────────────────────────────────── */
  const loginScreen = document.getElementById('adminLoginScreen');
  const dashboardEl = document.getElementById('adminDashboard');
  const loginForm   = document.getElementById('adminLoginForm');
  const logoutBtn   = document.getElementById('adminLogoutBtn');

  if (sessionStorage.getItem('skyAdminLoggedIn') === 'true') {
    showDashboard();
  }

  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const u = document.getElementById('adminUsername').value.trim();
      const p = document.getElementById('adminPassword').value;
      const errEl = document.getElementById('loginError');

      if (u === ADMIN.username && p === ADMIN.password) {
        sessionStorage.setItem('skyAdminLoggedIn', 'true');
        errEl.style.display = 'none';
        showDashboard();
      } else {
        errEl.style.display = 'block';
        errEl.textContent = '❌ Invalid username or password. Please try again.';
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      sessionStorage.removeItem('skyAdminLoggedIn');
      location.reload();
    });
  }

  function showDashboard() {
    loginScreen.style.display = 'none';
    dashboardEl.style.display = 'flex';
    loadDashboard();
    startClock();
  }

  /* ── Clock ───────────────────────────────────────────── */
  function startClock() {
    const el = document.getElementById('currentDateTime');
    if (!el) return;
    function tick() {
      el.textContent = new Date().toLocaleString('en-KE', {
        weekday: 'short', day: 'numeric', month: 'short',
        hour: '2-digit', minute: '2-digit'
      });
    }
    tick();
    setInterval(tick, 60000);
  }

  /* ── Navigation ──────────────────────────────────────── */
  window.switchPage = function (page) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');

    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) pageEl.style.display = 'block';

    const titles = {
      dashboard: 'Dashboard', inquiries: 'Student Inquiries',
      students: 'Students', teachers: 'Teachers',
      create: 'Create Accounts', classes: 'Classes',
      announcements: 'Announcements'
    };
    document.getElementById('adminPageTitle').textContent = titles[page] || page;
    loadData(page);
  };

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      switchPage(this.dataset.page);
    });
  });

  /* Mobile sidebar toggle */
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('adminSidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.style.display = 'flex';
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  /* ── Load Dashboard ──────────────────────────────────── */
  function loadDashboard() {
    const inquiries = DB.get('inquiries');
    const students  = DB.get('students');
    const teachers  = DB.get('teachers');
    const pending   = inquiries.filter(i => i.status === 'pending');

    setEl('totalInquiries', inquiries.length);
    setEl('totalStudents',  students.length);
    setEl('totalTeachers',  teachers.length);
    setEl('pendingInquiries', pending.length);

    // Inquiry badge
    const badge = document.getElementById('inquiryBadge');
    if (badge) { badge.textContent = pending.length; badge.style.display = pending.length ? 'inline' : 'none'; }

    // Recent inquiries
    const riEl = document.getElementById('recentInquiriesTable');
    if (riEl) {
      const recent = inquiries.slice(-5).reverse();
      riEl.innerHTML = recent.length === 0 ? '<div class="empty-state"><div class="empty-icon">📭</div><p>No inquiries yet</p></div>' :
        renderTable(['Name', 'Grade', 'Status', 'Date'], recent.map(i => [
          escHtml(i.studentName),
          escHtml(i.gradeLevel),
          `<span class="badge ${i.status === 'pending' ? 'badge-yellow' : 'badge-green'}">${i.status}</span>`,
          fmtDate(i.timestamp)
        ]));
    }

    // Recent students
    const rsEl = document.getElementById('recentStudentsTable');
    if (rsEl) {
      const recent = students.slice(-5).reverse();
      rsEl.innerHTML = recent.length === 0 ? '<div class="empty-state"><div class="empty-icon">👥</div><p>No students yet</p></div>' :
        renderTable(['Name', 'Username', 'Status'], recent.map(s => [
          escHtml(s.fullName),
          escHtml(s.username),
          `<span class="badge badge-green">active</span>`
        ]));
    }
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* ── Load Data per page ──────────────────────────────── */
  function loadData(page) {
    if (page === 'dashboard')     loadDashboard();
    else if (page === 'inquiries') renderInquiries();
    else if (page === 'students')  renderStudents();
    else if (page === 'teachers')  renderTeachers();
    else if (page === 'classes')   renderClasses();
    else if (page === 'announcements') renderAnnouncements();
  }

  /* ── Inquiries ───────────────────────────────────────── */
  function renderInquiries(filter = '') {
    const list = document.getElementById('inquiriesList');
    if (!list) return;
    let data = DB.get('inquiries');
    if (filter) data = data.filter(i =>
      i.studentName.toLowerCase().includes(filter) ||
      i.studentEmail.toLowerCase().includes(filter)
    );
    data = data.slice().reverse();

    if (!data.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">📭</div><h3>No inquiries found</h3><p>Inquiries submitted from the website will appear here.</p></div>';
      return;
    }

    list.innerHTML = data.map(inq => `
      <div class="card" style="margin-bottom:1rem;">
        <div class="card-header d-flex justify-between">
          <div>
            <strong>${escHtml(inq.studentName)}</strong>
            <span class="badge ${inq.status === 'pending' ? 'badge-yellow' : 'badge-green'}" style="margin-left:.5rem;">${inq.status}</span>
          </div>
          <small style="color:var(--gray-400);">${inq.id} · ${fmtDate(inq.timestamp)}</small>
        </div>
        <div class="card-body" style="font-size:.875rem;display:grid;grid-template-columns:1fr 1fr;gap:.5rem .75rem;">
          <div><strong>Email:</strong> ${escHtml(inq.studentEmail)}</div>
          <div><strong>Phone:</strong> ${escHtml(inq.studentPhone)}</div>
          <div><strong>Grade:</strong> ${escHtml(inq.gradeLevel)}</div>
          <div><strong>Parent Phone:</strong> ${escHtml(inq.parentPhone || '—')}</div>
          <div style="grid-column:1/-1;"><strong>Subjects:</strong> ${(inq.selectedSubjects || []).map(s => `<span class="badge badge-blue" style="margin:.1rem">${escHtml(s)}</span>`).join(' ')}</div>
          ${inq.message ? `<div style="grid-column:1/-1;"><strong>Note:</strong> ${escHtml(inq.message)}</div>` : ''}
        </div>
        <div class="card-footer">
          ${inq.status === 'pending' ? `<button class="btn-green" onclick="createFromInquiry('${inq.id}')">✅ Create Student Account</button>` : '<span class="badge badge-green">Account Created</span>'}
          <button class="btn-danger" onclick="deleteInquiry('${inq.id}')">Delete</button>
        </div>
      </div>
    `).join('');
  }

  const inquirySearch = document.getElementById('inquirySearch');
  if (inquirySearch) {
    inquirySearch.addEventListener('input', e => renderInquiries(e.target.value.toLowerCase()));
  }

  window.deleteInquiry = function (id) {
    if (!confirm('Delete this inquiry?')) return;
    let data = DB.get('inquiries').filter(i => i.id !== id);
    DB.set('inquiries', data);
    renderInquiries();
    loadDashboard();
    showToast('Inquiry deleted.');
  };

  window.createFromInquiry = function (id) {
    const inquiries = DB.get('inquiries');
    const inq = inquiries.find(i => i.id === id);
    if (!inq) return;

    // Prompt admin to set a password
    const pass = prompt(`Creating account for ${inq.studentName}\n\nSet a password for this student:`, '');
    if (pass === null) return; // cancelled
    if (!pass || pass.trim().length < 4) {
      showToast('Password must be at least 4 characters.', 'error');
      return;
    }

    const students = DB.get('students');
    const uname = inq.studentEmail.split('@')[0].replace(/[^a-z0-9.]/gi, '').toLowerCase();

    const student = {
      id:        'STD' + String(students.length + 1).padStart(4, '0'),
      fullName:  inq.studentName,
      username:  uname,
      password:  pass.trim(),
      email:     inq.studentEmail,
      phone:     inq.studentPhone,
      gradeLevel: inq.gradeLevel || '',
      subjects:  inq.selectedSubjects || [],
      status:    'active',
      createdAt: new Date().toISOString(),
    };

    DB.push('students', student);

    // Mark inquiry as processed
    const idx = inquiries.findIndex(i => i.id === id);
    inquiries[idx].status = 'account_created';
    DB.set('inquiries', inquiries);

    // Copy password to clipboard
    navigator.clipboard.writeText(pass).catch(() => {});

    showCredentialsModal(student.fullName, student.username, student.password, inq.studentEmail);
    
    renderInquiries();
    loadDashboard();
  };

  /* ── Students ─────────────────────────────────────────── */
  function renderStudents(filter = '') {
    const list = document.getElementById('studentsList');
    if (!list) return;
    let data = DB.get('students');
    if (filter) data = data.filter(s =>
      s.fullName.toLowerCase().includes(filter) ||
      s.username.toLowerCase().includes(filter)
    );

    if (!data.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><h3>No students yet</h3><p>Create student accounts from inquiries or manually.</p></div>';
      return;
    }

    list.innerHTML = `<div class="table-wrapper">` + renderTable(
      ['ID', 'Name', 'Username', 'Password', 'Joined', 'Actions'],
      data.map(s => [
        escHtml(s.id),
        escHtml(s.fullName),
        escHtml(s.username),
        `<span id="pwd_${s.id}" style="filter:blur(4px);cursor:pointer;user-select:none;" onclick="togglePassword('${s.id}', '${escHtml(s.password)}')">••••••••</span>`,
        fmtDate(s.createdAt),
        `<button class="btn-outline" style="padding:.3rem .65rem;font-size:.75rem;margin-right:.3rem;" onclick="changePassword('student','${s.id}')">🔑 Password</button>
         <button class="btn-danger" onclick="deleteStudent('${s.id}')">Delete</button>`
      ])
    ) + `</div>`;
  }

  const studentSearch = document.getElementById('studentSearch');
  if (studentSearch) {
    studentSearch.addEventListener('input', e => renderStudents(e.target.value.toLowerCase()));
  }

  window.deleteStudent = function (id) {
    if (!confirm('Delete this student?')) return;
    DB.set('students', DB.get('students').filter(s => s.id !== id));
    renderStudents();
    loadDashboard();
    showToast('Student deleted.');
  };

  /* ── Teachers ─────────────────────────────────────────── */
  function renderTeachers() {
    const list = document.getElementById('teachersList');
    if (!list) return;
    const data = DB.get('teachers');

    if (!data.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">👨‍🏫</div><h3>No teachers yet</h3><p>Create teacher accounts to get started.</p></div>';
      return;
    }

    list.innerHTML = `<div class="table-wrapper">` + renderTable(
      ['ID', 'Name', 'Username', 'Password', 'Subject', 'Joined', 'Actions'],
      data.map(t => [
        escHtml(t.id),
        escHtml(t.fullName),
        escHtml(t.username),
        `<span id="pwd_${t.id}" style="filter:blur(4px);cursor:pointer;user-select:none;" onclick="togglePassword('${t.id}', '${escHtml(t.password)}')">••••••••</span>`,
        `<span class="badge badge-green">${escHtml(t.subject || '—')}</span>`,
        fmtDate(t.createdAt),
        `<button class="btn-outline" style="padding:.3rem .65rem;font-size:.75rem;margin-right:.3rem;" onclick="changePassword('teacher','${t.id}')">🔑 Password</button>
         <button class="btn-danger" onclick="deleteTeacher('${t.id}')">Delete</button>`
      ])
    ) + `</div>`;
  }

  window.deleteTeacher = function (id) {
    if (!confirm('Delete this teacher?')) return;
    DB.set('teachers', DB.get('teachers').filter(t => t.id !== id));
    renderTeachers();
    loadDashboard();
    showToast('Teacher deleted.');
  };

  /* ── Change Password ──────────────────────────────────── */
  window.changePassword = function (type, id) {
    const label = type === 'student' ? 'student' : 'teacher';
    const newPass = prompt(`Enter new password for this ${label}:`);
    if (newPass === null) return; // cancelled
    if (!newPass || newPass.trim().length < 4) {
      showToast('Password must be at least 4 characters.', 'error');
      return;
    }
    const key = type === 'student' ? 'students' : 'teachers';
    const list = DB.get(key);
    const idx  = list.findIndex(u => u.id === id);
    if (idx === -1) { showToast('Account not found.', 'error'); return; }
    list[idx].password = newPass.trim();
    DB.set(key, list);
    showCredentialsModal(list[idx].fullName, list[idx].username, newPass.trim(), list[idx].email);
    if (type === 'student') renderStudents();
    else renderTeachers();
  };

  /* ── Toggle Password Visibility ───────────────────────── */
  window.togglePassword = function (id, password) {
    const el = document.getElementById('pwd_' + id);
    if (!el) return;
    
    if (el.style.filter === 'blur(4px)') {
      // Show password
      el.style.filter = 'none';
      el.textContent = password;
      el.style.fontWeight = '600';
      el.style.color = 'var(--primary)';
      
      // Copy to clipboard
      navigator.clipboard.writeText(password).then(() => {
        showToast('Password copied to clipboard! Click again to hide.');
      }).catch(() => {
        showToast('Password revealed! Click to hide.');
      });
    } else {
      // Hide password
      el.style.filter = 'blur(4px)';
      el.textContent = '••••••••';
      el.style.fontWeight = 'normal';
      el.style.color = '';
    }
  };

  /* ── Classes ─────────────────────────────────────────── */
  function renderClasses() {
    const el = document.getElementById('classesTable');
    if (!el) return;
    const data = DB.get('classes');

    if (!data.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">📚</div><h3>No classes scheduled</h3><p>Classes created by teachers will appear here.</p></div>';
      return;
    }

    el.innerHTML = `<div class="table-wrapper">` + renderTable(
      ['Title', 'Teacher', 'Subject', 'Date', 'Time', 'Status'],
      data.map(c => [
        escHtml(c.title),
        escHtml(c.teacherName),
        escHtml(c.subject),
        fmtDate(c.date),
        escHtml(c.time || '—'),
        `<span class="badge badge-green">scheduled</span>`
      ])
    ) + `</div>`;
  }

  /* ── Announcements ────────────────────────────────────── */
  function renderAnnouncements() {
    const el = document.getElementById('announcementList');
    if (!el) return;
    const data = DB.get('announcements').slice().reverse();

    if (!data.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">📢</div><p>No announcements yet</p></div>';
      return;
    }

    el.innerHTML = data.map(a => `
      <div style="border-bottom:1px solid var(--gray-100);padding:.9rem 0;">
        <div class="d-flex justify-between" style="margin-bottom:.25rem;">
          <strong style="font-size:.9rem;">${escHtml(a.title)}</strong>
          <span class="badge badge-blue">${escHtml(a.target)}</span>
        </div>
        <p style="font-size:.82rem;color:var(--gray-500);margin-bottom:.25rem;">${escHtml(a.message)}</p>
        <small style="color:var(--gray-400);">${fmtDate(a.createdAt)}</small>
      </div>
    `).join('');
  }

  const annForm = document.getElementById('announcementForm');
  if (annForm) {
    annForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const title   = document.getElementById('annTitle').value.trim();
      const message = document.getElementById('annMessage').value.trim();
      const target  = document.getElementById('annTarget').value;

      if (!title || !message) return;

      DB.push('announcements', {
        id: 'ANN' + Date.now(),
        title, message, target,
        createdAt: new Date().toISOString()
      });

      showToast('Announcement sent!');
      annForm.reset();
      renderAnnouncements();
    });
  }

  /* ── Create Student ───────────────────────────────────── */
  const createStudentForm = document.getElementById('createStudentForm');
  if (createStudentForm) {
    createStudentForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name     = document.getElementById('studentFullName').value.trim();
      const username = document.getElementById('studentUsername').value.trim();
      const password = document.getElementById('studentPassword').value.trim();

      if (!name || !username || !password) { showToast('Please fill all required fields.', 'error'); return; }

      const students = DB.get('students');
      if (students.find(s => s.username === username)) { showToast('Username already exists!', 'error'); return; }

      DB.push('students', {
        id:        'STD' + String(students.length + 1).padStart(4, '0'),
        fullName:  name, username, password,
        email:     document.getElementById('studentEmail').value.trim(),
        gradeLevel: document.getElementById('studentGrade').value,
        subjects:  [], status: 'active',
        createdAt: new Date().toISOString()
      });

      // Copy password to clipboard
      navigator.clipboard.writeText(password).catch(() => {});

      showCredentialsModal(name, username, password, document.getElementById('studentEmail').value.trim());
      createStudentForm.reset();
      loadDashboard();
      renderStudents();
    });
  }

  /* ── Create Teacher ───────────────────────────────────── */
  const createTeacherForm = document.getElementById('createTeacherForm');
  if (createTeacherForm) {
    createTeacherForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name     = document.getElementById('teacherFullName').value.trim();
      const username = document.getElementById('teacherUsername').value.trim();
      const password = document.getElementById('teacherPassword').value.trim();

      if (!name || !username || !password) { showToast('Please fill all required fields.', 'error'); return; }

      const teachers = DB.get('teachers');
      if (teachers.find(t => t.username === username)) { showToast('Username already exists!', 'error'); return; }

      DB.push('teachers', {
        id:       'TCH' + String(teachers.length + 1).padStart(4, '0'),
        fullName: name, username, password,
        email:    document.getElementById('teacherEmail').value.trim(),
        subject:  document.getElementById('teacherSubject').value,
        status: 'active',
        createdAt: new Date().toISOString()
      });

      // Copy password to clipboard
      navigator.clipboard.writeText(password).catch(() => {});

      showCredentialsModal(name, username, password, document.getElementById('teacherEmail').value.trim());
      createTeacherForm.reset();
      loadDashboard();
      renderTeachers();
    });
  }

  /* ── Credentials Modal ────────────────────────────────── */
  function showCredentialsModal(name, username, password, email) {
    // Remove any existing modal
    const existing = document.getElementById('credentialsModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'credentialsModal';
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;
      display:flex;align-items:center;justify-content:center;padding:1rem;
    `;
    modal.innerHTML = `
      <div style="background:#fff;border-radius:16px;padding:2rem;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;">
        <div style="font-size:2.5rem;margin-bottom:.5rem;">🎉</div>
        <h3 style="margin-bottom:.25rem;font-size:1.2rem;color:#0f1923;">Account Created!</h3>
        <p style="font-size:.85rem;color:#6b7280;margin-bottom:1.5rem;">Share these login credentials with <strong>${escHtml(name)}</strong></p>
        
        <div style="background:#f0fdf4;border:1.5px solid #10b981;border-radius:10px;padding:1.25rem;margin-bottom:1.25rem;text-align:left;">
          <div style="margin-bottom:.75rem;">
            <span style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;">Username</span>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-top:.2rem;">
              <code id="modal_username" style="font-size:1rem;font-weight:700;color:#0f1923;background:#e8f5e9;padding:.3rem .6rem;border-radius:6px;flex:1;">${escHtml(username)}</code>
              <button onclick="copyText('${escHtml(username)}','Username')" style="background:#10b981;color:#fff;border:none;border-radius:6px;padding:.3rem .7rem;cursor:pointer;font-size:.78rem;font-weight:600;">Copy</button>
            </div>
          </div>
          <div>
            <span style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;">Password</span>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-top:.2rem;">
              <code id="modal_password" style="font-size:1rem;font-weight:700;color:#0f1923;background:#e8f5e9;padding:.3rem .6rem;border-radius:6px;flex:1;">${escHtml(password)}</code>
              <button onclick="copyText('${escHtml(password)}','Password')" style="background:#10b981;color:#fff;border:none;border-radius:6px;padding:.3rem .7rem;cursor:pointer;font-size:.78rem;font-weight:600;">Copy</button>
            </div>
          </div>
        </div>

        ${email ? `<p style="font-size:.8rem;color:#6b7280;margin-bottom:1.25rem;">📧 Send credentials to: <strong>${escHtml(email)}</strong></p>` : ''}

        <button onclick="document.getElementById('credentialsModal').remove()" 
          style="background:#0f1923;color:#fff;border:none;border-radius:8px;padding:.75rem 2rem;cursor:pointer;font-weight:600;font-size:.9rem;width:100%;">
          ✅ Done — I've noted the credentials
        </button>
      </div>`;
    document.body.appendChild(modal);
  }

  window.copyText = function(text, label) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(label + ' copied to clipboard!');
    }).catch(() => {
      showToast(label + ' copied!');
    });
  };

  /* ── Generic Table Renderer ───────────────────────────── */
  function renderTable(headers, rows) {
    return `
      <table class="data-table">
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`;
  }

});
