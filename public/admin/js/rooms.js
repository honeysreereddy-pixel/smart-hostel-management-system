// ============================================================
// Room Management JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['admin']);
  if (!user) return;

  // Inject Navbar
  renderNavbar();
  NavbarUI.init();
  
  loadRooms();

  // Handle Form
  document.getElementById('roomForm').addEventListener('submit', handleSaveRoom);
});

function renderNavbar() {
  document.getElementById('mainNavbar').innerHTML = `
    <div class="navbar-brand">
      <div class="brand-icon">🏠</div>
      Smart <span>Hostel</span>
    </div>
    <ul class="navbar-nav">
      <li class="nav-item"><a href="/admin/dashboard.html" class="nav-link">Dashboard</a></li>
      <li class="nav-item"><a href="/admin/rooms.html" class="nav-link active">Rooms</a></li>
      <li class="nav-item"><a href="/admin/students.html" class="nav-link">Students</a></li>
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

async function loadRooms() {
  try {
    const rooms = await api.get(`/admin/rooms?_t=${Date.now()}`);
    const tbody = document.getElementById('roomTableBody');
    
    if (!rooms.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;">No rooms found.</td></tr>`;
      return;
    }

    tbody.innerHTML = rooms.map(r => `
      <tr>
        <td style="font-weight:700">#${r.room_number}</td>
        <td><span class="badge badge-info">${r.type}</span></td>
        <td>${r.occupied} / ${r.capacity}</td>
        <td>${r.floor}</td>
        <td>₹${r.price_per_month}</td>
        <td>
          <span class="badge ${r.occupied >= r.capacity ? 'badge-danger' : 'badge-success'}">
            ${r.occupied >= r.capacity ? 'Full' : 'Available'}
          </span>
        </td>
        <td style="font-size:0.85rem;color:var(--text-muted)">${r.assigned_students || 'None'}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="editRoom(${r.id})">✏️</button>
            <button class="btn btn-ghost btn-sm btn-icon" data-students="${r.assigned_students_data || ''}" onclick="openDeleteOptions(${r.id}, this)">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading rooms:', err);
    Toast.error('Failed to load rooms.');
  }
}

async function handleSaveRoom(e) {
  e.preventDefault();
  const id = document.getElementById('roomId').value;
  const data = {
    room_number: document.getElementById('roomNumber').value,
    type: document.getElementById('roomType').value,
    capacity: document.getElementById('capacity').value,
    floor: document.getElementById('floor').value,
    price_per_month: document.getElementById('price').value,
    amenities: document.getElementById('amenities').value,
  };

  const btn = document.getElementById('saveRoomBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    if (id) {
      await api.put(`/admin/rooms/${id}`, data);
      Toast.success('Room updated successfully.');
    } else {
      await api.post('/admin/rooms', data);
      Toast.success('Room created successfully.');
    }
    Modal.close('roomModal');
    loadRooms();
    resetForm();
  } catch (err) {
    Toast.error(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Room';
  }
}

async function editRoom(id) {
  try {
    const rooms = await api.get('/admin/rooms');
    const room = rooms.find(r => r.id == id);
    if (!room) return;

    document.getElementById('roomId').value = room.id;
    document.getElementById('roomNumber').value = room.room_number;
    document.getElementById('roomType').value = room.type;
    document.getElementById('capacity').value = room.capacity;
    document.getElementById('floor').value = room.floor;
    document.getElementById('price').value = room.price_per_month;
    document.getElementById('amenities').value = room.amenities || '';

    document.getElementById('modalTitle').textContent = '✏️ Edit Room';
    Modal.open('roomModal');
  } catch (err) {
    Toast.error('Failed to load room data.');
  }
}

function openDeleteOptions(roomId, btnElement) {
  const listContainer = document.getElementById('roomStudentsList');
  const studentsData = btnElement.getAttribute('data-students');
  
  if (!studentsData || studentsData === 'undefined') {
    listContainer.innerHTML = '<p style="color:var(--text-muted); font-size:0.9rem;">No students are currently assigned to this room.</p>';
  } else {
    // Parse the data: "4:Aarav Singh|7:Priya Patel"
    const students = studentsData.split('|').map(s => {
       const parts = s.split(':');
       return { id: parts[0], name: parts[1] };
    });
    
    listContainer.innerHTML = Object.values(students).map(s => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px; background: var(--bg-color); border-radius: 6px; margin-bottom: 8px;">
        <span style="font-weight: 500;">${s.name}</span>
        <button class="btn btn-outline btn-sm" style="color: var(--error); border-color: var(--error);" onclick="removeStudentFromRoom(${roomId}, ${s.id}, event)">Remove</button>
      </div>
    `).join('');
  }

  const deleteBtn = document.getElementById('btnDeleteEntireRoom');
  deleteBtn.onclick = () => deleteRoom(roomId);

  Modal.open('deleteRoomModal');
}

async function removeStudentFromRoom(roomId, studentId, event) {
  if (!confirm('Remove this student from the room?')) return;
  try {
    if (event) {
      event.target.textContent = 'Removing...';
      event.target.disabled = true;
    }
    await api.delete(`/admin/rooms/${roomId}/student/${studentId}`);
    Toast.success('Student removed from room.');
    Modal.close('deleteRoomModal');
    loadRooms();
  } catch (err) {
    Toast.error('Failed to remove student.');
  }
}

async function deleteRoom(id) {
  if (!confirm('Are you absolutely sure you want to delete this room completely? This cannot be undone.')) return;
  try {
    await api.delete(`/admin/rooms/${id}`);
    Toast.success('Room deleted successfully.');
    Modal.close('deleteRoomModal');
    loadRooms();
  } catch (err) {
    Toast.error('Failed to delete room.');
  }
}

function resetForm() {
  document.getElementById('roomForm').reset();
  document.getElementById('roomId').value = '';
  document.getElementById('modalTitle').textContent = '🏢 Add New Room';
}
