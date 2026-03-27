// ============================================================
// Manager Rooms JS – Hostel Management System
// ============================================================

let allRooms = [];
let allStudents = [];
let activeFilter = 'all';
let vacateStudentId = null;

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['manager', 'admin']);
  if (!user) return;

  NavbarUI.init();
  loadRooms();
  loadStudents();
  setupFilterTabs();
});

function setupFilterTabs() {
  document.querySelectorAll('#filterTabs .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#filterTabs .filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.filter;
      renderRooms();
    });
  });
}

async function loadRooms() {
  try {
    allRooms = await api.get('/manager/rooms');
    renderRooms();
  } catch (err) {
    document.getElementById('roomTableBody').innerHTML =
      '<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--error)">Failed to load rooms.</td></tr>';
  }
}

async function loadStudents() {
  try {
    allStudents = await api.get('/manager/students');
    const sel = document.getElementById('assignStudentId');
    sel.innerHTML = '<option value="">Select Student...</option>' +
      allStudents.map(s => `<option value="${s.id}">${s.name} ${s.room_number ? `(Room ${s.room_number})` : '(Unassigned)'}</option>`).join('');
  } catch (_) {}
}

function renderRooms() {
  const tbody = document.getElementById('roomTableBody');
  let rooms = allRooms;

  if (activeFilter === 'available') rooms = rooms.filter(r => r.occupied < r.capacity);
  else if (activeFilter === 'full') rooms = rooms.filter(r => r.occupied >= r.capacity);

  if (!rooms.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px">No rooms found.</td></tr>';
    return;
  }

  tbody.innerHTML = rooms.map(r => {
    const pct = r.capacity > 0 ? Math.round((r.occupied / r.capacity) * 100) : 0;
    const isFull = r.occupied >= r.capacity;
    const statusBadge = isFull
      ? '<span class="badge badge-danger">Full</span>'
      : r.occupied === 0
        ? '<span class="badge badge-success">Available</span>'
        : '<span class="badge badge-warning">Partial</span>';

    return `
      <tr>
        <td><strong>${r.room_number}</strong></td>
        <td>${capitalize(r.type)}</td>
        <td>Floor ${r.floor}</td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="occupancy-bar" style="width:80px">
              <div class="occupancy-fill ${pct > 80 ? 'high' : pct > 40 ? 'med' : 'low'}" style="width:${pct}%"></div>
            </div>
            <span style="font-size:0.8rem;color:var(--text-muted)">${r.occupied}/${r.capacity}</span>
          </div>
        </td>
        <td style="font-size:0.85rem;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.assigned_students || '<em style="color:var(--text-muted)">None</em>'}</td>
        <td>₹${Number(r.price_per_month).toLocaleString()}</td>
        <td>${statusBadge}</td>
        <td>
          ${r.assigned_students ? `<button class="btn btn-sm btn-danger" onclick="openVacate('${r.assigned_students}', ${r.id})">Vacate</button>` : ''}
        </td>
      </tr>`;
  }).join('');
}

function openAssignModal() {
  // Populate available rooms
  const sel = document.getElementById('assignRoomId');
  sel.innerHTML = '<option value="">Select Room...</option>' +
    allRooms.filter(r => r.occupied < r.capacity)
      .map(r => `<option value="${r.id}">Room ${r.room_number} (${r.type}, ${r.occupied}/${r.capacity} occupied)</option>`)
      .join('');
  document.getElementById('assignModal').classList.add('active');
}

async function submitAssign() {
  const student_id = document.getElementById('assignStudentId').value;
  const room_id = document.getElementById('assignRoomId').value;
  if (!student_id || !room_id) return showToast('Please select both student and room.', 'error');
  try {
    await api.post('/manager/assign-room', { student_id: Number(student_id), room_id: Number(room_id) });
    closeModal('assignModal');
    showToast('Room assigned successfully!', 'success');
    loadRooms();
    loadStudents();
  } catch (err) {
    showToast(err.message || 'Failed to assign room.', 'error');
  }
}

function openVacate(name, roomId) {
  // Find the student ID from the room
  const room = allRooms.find(r => r.id === roomId);
  if (!room) return;
  // Find student in allStudents
  const student = allStudents.find(s => s.room_number === room.room_number);
  if (!student) return showToast('Cannot determine student to vacate.', 'error');
  vacateStudentId = student.id;
  document.getElementById('vacateStudentName').textContent = student.name;
  document.getElementById('vacateModal').classList.add('active');
}

async function confirmVacate() {
  if (!vacateStudentId) return;
  try {
    await api.post('/manager/vacate-room', { student_id: vacateStudentId });
    closeModal('vacateModal');
    showToast('Room vacated successfully!', 'success');
    vacateStudentId = null;
    loadRooms();
    loadStudents();
  } catch (err) {
    showToast(err.message || 'Failed to vacate room.', 'error');
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function showToast(msg, type = 'info') {
  if (window.Toast) window.Toast.show(msg, type);
  else alert(msg);
}
