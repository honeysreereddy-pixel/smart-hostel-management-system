// ============================================================
// Student Management JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['admin']);
  if (!user) return;

  renderNavbar();
  NavbarUI.init();
  
  loadStudents();

  // Handle Forms
  document.getElementById('studentForm').addEventListener('submit', handleSaveStudent);
  document.getElementById('assignRoomForm').addEventListener('submit', handleAssignRoom);
});

function renderNavbar() {
  document.getElementById('mainNavbar').innerHTML = `
    <div class="navbar-brand">
      <div class="brand-icon">🏠</div>
      Smart <span>Hostel</span>
    </div>
    <ul class="navbar-nav">
      <li class="nav-item"><a href="/admin/dashboard.html" class="nav-link">Dashboard</a></li>
      <li class="nav-item"><a href="/admin/rooms.html" class="nav-link">Rooms</a></li>
      <li class="nav-item"><a href="/admin/students.html" class="nav-link active">Students</a></li>
      <li class="nav-item"><a href="/admin/fees.html" class="nav-link">Fees</a></li>
      <li class="nav-item dropdown">
        <div class="user-badge">
          <div class="user-avatar" id="userAvatar">A</div>
          <span id="userName">Admin</span>
          <div class="dropdown-menu">
            <a href="#" class="dropdown-item logout-btn">🚪 Logout</a>
          </div>
        </div>
      </li>
    </ul>
  `;
}

async function loadStudents() {
  try {
    const students = await api.get('/admin/students');
    const tbody = document.getElementById('studentTableBody');
    
    if (!students.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;">No students registered.</td></tr>`;
      return;
    }

    tbody.innerHTML = students.map(s => `
      <tr>
        <td>
          <div style="font-weight:700">${s.name}</div>
          <div style="font-size:0.8rem;color:var(--text-muted)">${s.email}</div>
        </td>
        <td style="font-size:0.85rem">${s.phone || '—'}</td>
        <td>
          ${s.room_number ? `<span class="badge badge-info">${s.room_number} (${s.room_type})</span>` : 
          `<button class="btn btn-outline btn-sm" onclick="openAssignModal(${s.id})">🔑 Assign</button>`}
        </td>
        <td>
          <span class="badge ${s.fee_status === 'paid' ? 'badge-success' : 'badge-danger'}">
            ${s.fee_status ? s.fee_status.toUpperCase() : 'NO RECORD'}
          </span>
        </td>
        <td>${formatDate(s.created_at)}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="editStudent(${s.id})">✏️</button>
            <button class="btn btn-ghost btn-sm btn-icon" onclick="deleteStudent(${s.id})">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading students:', err);
    Toast.error('Failed to load students.');
  }
}

async function handleSaveStudent(e) {
  e.preventDefault();
  const id = document.getElementById('studentId').value;
  const data = {
    name: document.getElementById('studentName').value,
    email: document.getElementById('studentEmail').value,
    phone: document.getElementById('studentPhone').value,
    address: document.getElementById('studentAddress').value,
  };
  
  if (!id) data.password = document.getElementById('studentPassword').value;

  const btn = document.getElementById('saveStudentBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    if (id) {
      await api.put(`/admin/students/${id}`, data);
      Toast.success('Student updated.');
    } else {
      await api.post('/admin/students', data);
      Toast.success('Student registered.');
    }
    closeStudentModal();
    loadStudents();
  } catch (err) {
    Toast.error(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = id ? 'Update' : 'Register';
  }
}

async function editStudent(id) {
  try {
    const students = await api.get('/admin/students');
    const s = students.find(x => x.id == id);
    if (!s) return;

    document.getElementById('studentId').value = s.id;
    document.getElementById('studentName').value = s.name;
    document.getElementById('studentEmail').value = s.email;
    document.getElementById('studentPhone').value = s.phone || '';
    document.getElementById('studentAddress').value = s.address || '';
    
    document.getElementById('passwordGroup').style.display = 'none';
    document.getElementById('studentModalTitle').textContent = '✏️ Edit Student';
    document.getElementById('saveStudentBtn').textContent = 'Update';
    
    Modal.open('studentModal');
  } catch (err) {
    Toast.error('Failed to load student data.');
  }
}

async function deleteStudent(id) {
  if (!confirm('Are you sure? This will remove the student record.')) return;
  try {
    await api.delete(`/admin/students/${id}`);
    Toast.success('Student deleted.');
    loadStudents();
  } catch (err) {
    Toast.error('Failed to delete student.');
  }
}

async function openAssignModal(studentId) {
  document.getElementById('assignStudentId').value = studentId;
  const select = document.getElementById('availableRooms');
  select.innerHTML = '<option value="">Loading...</option>';
  Modal.open('assignRoomModal');

  try {
    const rooms = await api.get('/admin/rooms');
    const available = rooms.filter(r => r.occupied < r.capacity);
    
    if (!available.length) {
      select.innerHTML = '<option value="">No rooms available</option>';
    } else {
      select.innerHTML = available.map(r => `
        <option value="${r.id}">Room ${r.room_number} (${r.type} - ₹${r.price_per_month})</option>
      `).join('');
    }
  } catch (err) {
    select.innerHTML = '<option value="">Error loading rooms</option>';
  }
}

async function handleAssignRoom(e) {
  e.preventDefault();
  const student_id = document.getElementById('assignStudentId').value;
  const room_id = document.getElementById('availableRooms').value;

  if (!room_id) return Toast.warning('Please select a room.');

  try {
    await api.post('/admin/assign-room', { student_id, room_id });
    Toast.success('Room assigned successfully!');
    Modal.close('assignRoomModal');
    loadStudents();
  } catch (err) {
    Toast.error(err.message);
  }
}

function closeStudentModal() {
  Modal.close('studentModal');
  document.getElementById('studentForm').reset();
  document.getElementById('studentId').value = '';
  document.getElementById('passwordGroup').style.display = 'block';
  document.getElementById('studentModalTitle').textContent = '👤 Register New Student';
  document.getElementById('saveStudentBtn').textContent = 'Register';
}
