/* Smart Mess Queue Manager - Interactive JavaScript Application Engine */

document.addEventListener('DOMContentLoaded', () => {
  // Global Application State
  const state = {
    currentUser: null,
    registeredStudents: [],
    fifoQueue: [],
    tokenCounter: 1,
    servedCount: 0,
    activeSection: 'dashboard'
  };

  // DOM Element Selections - Authentication
  const loginContainer = document.getElementById('login-container');
  const appLayout = document.getElementById('app-layout');
  const loginForm = document.getElementById('login-form');
  const studentRollInput = document.getElementById('student-roll');
  const passwordInput = document.getElementById('student-password');
  const togglePasswordIcon = document.getElementById('toggle-password');
  const loginAlert = document.getElementById('login-alert');
  const forgotPasswordBtn = document.getElementById('forgot-password-btn');

  // DOM Element Selections - Layout & Navigation
  const sidebarNav = document.getElementById('sidebar-nav');
  const mobileToggleBtn = document.getElementById('mobile-toggle');
  const sidebar = document.getElementById('sidebar');
  const currentSectionTitle = document.getElementById('current-section-title');
  const userProfileDisplay = document.getElementById('user-profile-display');

  // DOM Element Selections - Form Dynamic Dropdowns
  const hostelSelect = document.getElementById('reg-hostel');
  const blockFloorSelect = document.getElementById('reg-block-floor');

  // DOM Element Selections - Token & Queue
  const regForm = document.getElementById('registration-form');
  const tokenForm = document.getElementById('token-form');
  const tokenDisplayBox = document.getElementById('token-display-box');
  const queueTableBody = document.getElementById('queue-table-body');
  const queueEmptyMsg = document.getElementById('queue-empty-msg');
  const btnServeStudent = document.getElementById('btn-serve-student');
  const btnRefreshQueue = document.getElementById('btn-refresh-queue');
  const btnAddSampleQueue = document.getElementById('btn-add-queue-modal');

  // DOM Element Selections - Reports & Storage
  const btnDownloadReport = document.getElementById('btn-download-report');
  const btnGenerateReport = document.getElementById('btn-generate-report');
  const filePreviewStudent = document.getElementById('file-preview-student');
  const filePreviewToken = document.getElementById('file-preview-token');
  const filePreviewQueue = document.getElementById('file-preview-queue');

  /* ==========================================================================
     1. AUTHENTICATION LOGIC
     ========================================================================== */
  
  // Show / Hide Password Toggle
  if (togglePasswordIcon && passwordInput) {
    togglePasswordIcon.addEventListener('click', () => {
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      togglePasswordIcon.classList.toggle('fa-eye');
      togglePasswordIcon.classList.toggle('fa-eye-slash');
    });
  }

  // Forgot Password Action (UI Notice)
  if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener('click', (e) => {
      e.preventDefault();
      alert('Note for Student Login: Your Password is the same as your Student Roll Number (User ID). Any matching Roll Number will grant instant access.');
    });
  }

  // Login Form Submission Rule: User ID == Password
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rollNumber = studentRollInput.value.trim();
      const password = passwordInput.value.trim();

      if (!rollNumber || !password) {
        showLoginAlert('Please enter both Roll Number and Password.', 'error');
        return;
      }

      if (rollNumber === password) {
        showLoginAlert('Login Successful! Redirecting to Dashboard...', 'success');
        state.currentUser = rollNumber;
        
        if (userProfileDisplay) {
          userProfileDisplay.textContent = rollNumber.toUpperCase();
        }

        setTimeout(() => {
          loginContainer.style.display = 'none';
          appLayout.style.display = 'flex';
          switchSection('dashboard');
        }, 800);
      } else {
        showLoginAlert('Invalid Roll Number or Password.', 'error');
      }
    });
  }

  function showLoginAlert(msg, type) {
    loginAlert.textContent = msg;
    loginAlert.className = `alert-message ${type}`;
    loginAlert.style.display = 'flex';
  }

  // Logout Handler
  document.querySelectorAll('.logout-btn-trigger').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('Are you sure you want to log out?')) {
        state.currentUser = null;
        appLayout.style.display = 'none';
        loginContainer.style.display = 'flex';
        studentRollInput.value = '';
        passwordInput.value = '';
        loginAlert.style.display = 'none';
      }
    });
  });

  /* ==========================================================================
     2. NAVIGATION & SPA SECTION SWITCHING
     ========================================================================== */

  function switchSection(sectionId) {
    state.activeSection = sectionId;

    // Update section visibility
    document.querySelectorAll('.page-section').forEach(sec => {
      sec.classList.remove('active-section');
    });

    const targetSection = document.getElementById(`section-${sectionId}`);
    if (targetSection) {
      targetSection.classList.add('active-section');
    }

    // Update sidebar active link highlight
    document.querySelectorAll('.nav-item-link').forEach(link => {
      if (link.dataset.section === sectionId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Update navbar title
    const sectionNames = {
      dashboard: '🏠 Dashboard',
      about: 'ℹ About Project',
      features: '⭐ Features',
      registration: '🎓 Student Registration',
      token: '🎫 Token Generation',
      queue: '📋 Queue Management',
      waiting: '⏱ Waiting Time',
      alerts: '🔔 Alerts',
      reports: '📊 Reports',
      storage: '💾 File Storage',
      contact: '📞 Contact'
    };

    if (currentSectionTitle && sectionNames[sectionId]) {
      currentSectionTitle.innerHTML = sectionNames[sectionId];
    }

    // Close mobile drawer if open
    if (sidebar.classList.contains('show-mobile')) {
      sidebar.classList.remove('show-mobile');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Refresh dynamic views
    if (sectionId === 'queue') renderQueueTable();
    if (sectionId === 'waiting') updateWaitingTimeMetrics();
    if (sectionId === 'storage') updateFileStoragePreviews();
    if (sectionId === 'reports') updateReportMetrics();
  }

  // Sidebar link event listeners
  if (sidebarNav) {
    sidebarNav.addEventListener('click', (e) => {
      const link = e.target.closest('.nav-item-link');
      if (link && link.dataset.section) {
        e.preventDefault();
        switchSection(link.dataset.section);
      }
    });
  }

  // Mobile menu drawer toggle
  if (mobileToggleBtn && sidebar) {
    mobileToggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('show-mobile');
    });
  }

  // Quick Action Buttons on Dashboard / Hero
  document.querySelectorAll('[data-navigate]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = btn.dataset.navigate;
      if (target) switchSection(target);
    });
  });

  /* ==========================================================================
     3. DYNAMIC HOSTEL -> BLOCK / FLOOR DROPDOWN LOGIC
     ========================================================================== */

  if (hostelSelect && blockFloorSelect) {
    hostelSelect.addEventListener('change', () => {
      const selectedHostel = hostelSelect.value;
      blockFloorSelect.innerHTML = '<option value="">Select Block / Floor</option>';

      if (selectedHostel === 'KIEW Hostel') {
        const options = ['1st Floor', '2nd Floor', '3rd Floor', '4th Floor'];
        options.forEach(opt => {
          const el = document.createElement('option');
          el.value = opt;
          el.textContent = opt;
          blockFloorSelect.appendChild(el);
        });
      } else if (selectedHostel === 'KIET Boys Hostel') {
        const options = ['E-Block (2nd Year)', 'D-Block (3rd & 4th Year)'];
        options.forEach(opt => {
          const el = document.createElement('option');
          el.value = opt;
          el.textContent = opt;
          blockFloorSelect.appendChild(el);
        });
      }
    });
  }

  /* ==========================================================================
     4. STUDENT REGISTRATION FORM
     ========================================================================== */

  if (regForm) {
    regForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('reg-name').value.trim();
      const roll = document.getElementById('reg-roll').value.trim();
      const hostel = document.getElementById('reg-hostel').value;
      const blockFloor = document.getElementById('reg-block-floor').value;
      const room = document.getElementById('reg-room').value.trim();
      const meal = document.getElementById('reg-meal').value;
      const mobile = document.getElementById('reg-mobile').value.trim();

      if (!name || !roll || !hostel || !blockFloor || !room || !meal || !mobile) {
        alert('Please fill in all required registration fields.');
        return;
      }

      const studentRecord = {
        name,
        roll,
        hostel,
        blockFloor,
        room,
        meal,
        mobile,
        timestamp: new Date().toLocaleTimeString()
      };

      state.registeredStudents.push(studentRecord);
      alert(`Student "${name}" (${roll}) successfully registered! You can now generate a mess queue token.`);
      
      // Auto-populate token generation fields for convenience
      const tokenNameInput = document.getElementById('token-student-name');
      const tokenRollInput = document.getElementById('token-student-roll');
      if (tokenNameInput) tokenNameInput.value = name;
      if (tokenRollInput) tokenRollInput.value = roll;

      regForm.reset();
      switchSection('token');
    });

    regForm.addEventListener('reset', () => {
      if (blockFloorSelect) {
        blockFloorSelect.innerHTML = '<option value="">Select Block / Floor</option>';
      }
    });
  }

  /* ==========================================================================
     5. AUTOMATIC TOKEN GENERATION (FIFO QUEUE INTEGRATION)
     ========================================================================== */

  if (tokenForm) {
    tokenForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const studentName = document.getElementById('token-student-name').value.trim();
      const studentRoll = document.getElementById('token-student-roll').value.trim();

      if (!studentName || !studentRoll) {
        alert('Please enter Student Name and Roll Number.');
        return;
      }

      // Generate Auto Token ID (e.g., T001, T002, T003...)
      const tokenId = `T${String(state.tokenCounter).padStart(3, '0')}`;
      state.tokenCounter++;

      const queuePosition = state.fifoQueue.length + 1;
      const estimatedWaitTimeMinutes = queuePosition * 5; // 5 minutes per student estimate

      const tokenObj = {
        tokenId,
        name: studentName,
        roll: studentRoll,
        position: queuePosition,
        estimatedWait: `${estimatedWaitTimeMinutes} mins`,
        status: queuePosition === 1 ? 'Serving Next' : 'Waiting',
        timestamp: new Date().toLocaleTimeString()
      };

      state.fifoQueue.push(tokenObj);

      // Display Generated Token Details Card
      document.getElementById('disp-token-id').textContent = tokenId;
      document.getElementById('disp-student-name').textContent = studentName;
      document.getElementById('disp-roll-no').textContent = studentRoll;
      document.getElementById('disp-queue-pos').textContent = `#${queuePosition}`;
      document.getElementById('disp-est-wait').textContent = `${estimatedWaitTimeMinutes} Mins`;
      
      tokenDisplayBox.style.display = 'block';
      tokenDisplayBox.scrollIntoView({ behavior: 'smooth' });

      updateDashboardStats();
      renderQueueTable();
    });
  }

  // Print Token Functionality
  const btnPrintToken = document.getElementById('btn-print-token');
  if (btnPrintToken) {
    btnPrintToken.addEventListener('click', () => {
      window.print();
    });
  }

  /* ==========================================================================
     6. QUEUE MANAGEMENT & FIFO ALGORITHM (DEQUEUE / SERVE)
     ========================================================================== */

  function renderQueueTable() {
    if (!queueTableBody) return;

    queueTableBody.innerHTML = '';

    if (state.fifoQueue.length === 0) {
      if (queueEmptyMsg) queueEmptyMsg.style.display = 'block';
      return;
    }

    if (queueEmptyMsg) queueEmptyMsg.style.display = 'none';

    state.fifoQueue.forEach((item, index) => {
      const tr = document.createElement('tr');
      const isFirst = index === 0;

      tr.innerHTML = `
        <td><strong style="color: var(--primary-dark);">${item.tokenId}</strong></td>
        <td>${item.name}</td>
        <td><code>${item.roll}</code></td>
        <td><span class="badge-status ${isFirst ? 'badge-serving' : 'badge-waiting'}">Position ${index + 1}</span></td>
        <td>
          <span class="badge-status ${isFirst ? 'badge-serving' : 'badge-waiting'}">
            <i class="fa-solid ${isFirst ? 'fa-bowl-food' : 'fa-clock'}"></i>
            ${isFirst ? 'Serving Now' : 'In Queue'}
          </span>
        </td>
      `;
      queueTableBody.appendChild(tr);
    });

    updateDashboardStats();
  }

  // Dequeue / Serve Student Button (FIFO Head Removal)
  if (btnServeStudent) {
    btnServeStudent.addEventListener('click', () => {
      if (state.fifoQueue.length === 0) {
        alert('Queue is currently empty! No students to serve.');
        return;
      }

      const servedStudent = state.fifoQueue.shift(); // FIFO pop
      state.servedCount++;

      // Recalculate positions for remaining students
      state.fifoQueue.forEach((item, idx) => {
        item.position = idx + 1;
        item.estimatedWait = `${(idx + 1) * 5} mins`;
        if (idx === 0) item.status = 'Serving Next';
      });

      alert(`Token ${servedStudent.tokenId} (${servedStudent.name}) has been SERVED successfully! FIFO Queue updated.`);
      renderQueueTable();
      updateDashboardStats();
    });
  }

  // Refresh Queue Button
  if (btnRefreshQueue) {
    btnRefreshQueue.addEventListener('click', () => {
      renderQueueTable();
      alert('Queue status refreshed.');
    });
  }

  // Add Direct Student to Queue Modal Action
  if (btnAddSampleQueue) {
    btnAddSampleQueue.addEventListener('click', () => {
      const name = prompt('Enter Student Name for Quick Queue Entry:');
      const roll = prompt('Enter Roll Number:');
      if (name && roll) {
        const tokenId = `T${String(state.tokenCounter).padStart(3, '0')}`;
        state.tokenCounter++;
        const queuePosition = state.fifoQueue.length + 1;
        state.fifoQueue.push({
          tokenId,
          name,
          roll,
          position: queuePosition,
          estimatedWait: `${queuePosition * 5} mins`,
          status: queuePosition === 1 ? 'Serving Next' : 'Waiting',
          timestamp: new Date().toLocaleTimeString()
        });
        renderQueueTable();
        alert(`Student ${name} added to Queue with Token ${tokenId}.`);
      }
    });
  }

  /* ==========================================================================
     7. METRICS & STATS UPDATE
     ========================================================================== */

  function updateDashboardStats() {
    const qSize = state.fifoQueue.length;
    const estWait = qSize * 5;

    // Dashboard Stats
    const dashQueueSize = document.getElementById('stat-queue-size');
    const dashEstWait = document.getElementById('stat-est-wait');
    const dashServed = document.getElementById('stat-served-count');

    if (dashQueueSize) dashQueueSize.textContent = qSize;
    if (dashEstWait) dashEstWait.textContent = qSize > 0 ? `${estWait} mins` : '0 mins';
    if (dashServed) dashServed.textContent = state.servedCount;
  }

  function updateWaitingTimeMetrics() {
    const qSize = state.fifoQueue.length;
    const estWait = qSize * 5;
    const avgWait = qSize > 0 ? 5 : 0;

    const elQSize = document.getElementById('wt-current-queue');
    const elEstWait = document.getElementById('wt-est-wait');
    const elAvgWait = document.getElementById('wt-avg-wait');

    if (elQSize) elQSize.textContent = qSize;
    if (elEstWait) elEstWait.textContent = `${estWait} mins`;
    if (elAvgWait) elAvgWait.textContent = `${avgWait} mins`;

    drawWaitingTimeChart();
  }

  function drawWaitingTimeChart() {
    const canvas = document.getElementById('waiting-chart-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.parentElement.clientWidth || 600;
    const height = canvas.height = 240;

    ctx.clearRect(0, 0, width, height);

    // Draw background grid lines
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 40; i < height - 30; i += 40) {
      ctx.beginPath();
      ctx.moveTo(50, i);
      ctx.lineTo(width - 20, i);
      ctx.stroke();
    }

    // Chart bar data
    const labels = ['7:30 AM', '8:30 AM', '12:30 PM', '1:30 PM', '7:30 PM', '8:30 PM'];
    const values = [12, 35, 45, 28, 40, 18]; // Meal peak distributions
    const barWidth = 40;
    const gap = (width - 100) / labels.length;

    labels.forEach((label, idx) => {
      const x = 70 + idx * gap;
      const barHeight = (values[idx] / 50) * (height - 80);
      const y = height - 40 - barHeight;

      // Draw Bar Gradient
      const grad = ctx.createLinearGradient(0, y, 0, height - 40);
      grad.addColorStop(0, '#2563eb');
      grad.addColorStop(1, '#93c5fd');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, [6, 6, 0, 0]);
      ctx.fill();

      // Draw Value Label
      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 11px Poppins';
      ctx.textAlign = 'center';
      ctx.fillText(`${values[idx]}m`, x + barWidth / 2, y - 8);

      // Draw Time Label
      ctx.fillStyle = '#64748b';
      ctx.font = '11px Poppins';
      ctx.fillText(label, x + barWidth / 2, height - 18);
    });
  }

  /* ==========================================================================
     8. FILE STORAGE SIMULATOR (.txt / .csv FILE PREVIEWS)
     ========================================================================== */

  function updateFileStoragePreviews() {
    if (filePreviewStudent) {
      if (state.registeredStudents.length === 0) {
        filePreviewStudent.textContent = `# student_records.csv (Empty Storage File)\nName,Roll_Number,Hostel,Block_Floor,Room,Meal,Mobile,Timestamp\n# Waiting for student registration data...`;
      } else {
        let csv = `# student_records.csv\nName,Roll_Number,Hostel,Block_Floor,Room,Meal,Mobile,Timestamp\n`;
        state.registeredStudents.forEach(s => {
          csv += `"${s.name}","${s.roll}","${s.hostel}","${s.blockFloor}","${s.room}","${s.meal}","${s.mobile}","${s.timestamp}"\n`;
        });
        filePreviewStudent.textContent = csv;
      }
    }

    if (filePreviewToken) {
      if (state.fifoQueue.length === 0 && state.servedCount === 0) {
        filePreviewToken.textContent = `# token_records.txt (Empty Token Log File)\n[TOKEN_ID] | [ROLL_NO] | [STATUS] | [TIMESTAMP]\n# No token records generated yet.`;
      } else {
        let txt = `# token_records.txt\n[TOKEN_ID] | [ROLL_NO] | [STATUS] | [TIMESTAMP]\n`;
        state.fifoQueue.forEach(t => {
          txt += `${t.tokenId} | ${t.roll} | QUEUED | ${t.timestamp}\n`;
        });
        filePreviewToken.textContent = txt;
      }
    }

    if (filePreviewQueue) {
      filePreviewQueue.textContent = JSON.stringify({
        data_structure: "Queue (FIFO)",
        algorithm: "First-In-First-Out Queue Manager",
        current_queue_size: state.fifoQueue.length,
        total_served_today: state.servedCount,
        head_of_queue: state.fifoQueue[0] || null,
        queue_items: state.fifoQueue
      }, null, 2);
    }
  }

  /* ==========================================================================
     9. REPORTS & CSV EXPORT
     ========================================================================== */

  function updateReportMetrics() {
    const elReg = document.getElementById('rpt-total-students');
    const elServed = document.getElementById('rpt-served-students');
    const elPending = document.getElementById('rpt-pending-students');
    const elWait = document.getElementById('rpt-avg-wait');

    if (elReg) elReg.textContent = state.registeredStudents.length;
    if (elServed) elServed.textContent = state.servedCount;
    if (elPending) elPending.textContent = state.fifoQueue.length;
    if (elWait) elWait.textContent = state.fifoQueue.length > 0 ? `${state.fifoQueue.length * 5} mins` : '0 mins';
  }

  if (btnGenerateReport) {
    btnGenerateReport.addEventListener('click', () => {
      updateReportMetrics();
      alert('Report summary generated successfully!');
    });
  }

  if (btnDownloadReport) {
    btnDownloadReport.addEventListener('click', () => {
      if (state.registeredStudents.length === 0 && state.fifoQueue.length === 0) {
        alert('No data available to download. Register students or generate tokens first.');
        return;
      }

      let csvContent = "data:text/csv;charset=utf-8,Type,TokenID,Name,Roll,Status,Timestamp\n";
      
      state.fifoQueue.forEach(q => {
        csvContent += `Queue,${q.tokenId},${q.name},${q.roll},Waiting,${q.timestamp}\n`;
      });

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `mess_queue_report_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  }

  /* Simulated Alert Triggers */
  document.querySelectorAll('.trigger-sim-alert').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.alertType;
      if (type === 'token') alert('🔔 ALERT SIMULATION: "Token T001 is now READY at Counter #1!"');
      if (type === 'queue') alert('🔔 ALERT SIMULATION: "Queue updated: 3 students ahead of you."');
      if (type === 'meal') alert('🔔 ALERT SIMULATION: "Lunch Session is now OPEN!"');
      if (type === 'sms') alert('📲 SMS ALERT SIMULATION: "SMS sent to Student Mobile: Your Mess Token T001 is approaching!"');
    });
  });

});
