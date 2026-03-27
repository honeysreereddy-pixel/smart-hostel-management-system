// ============================================================
// Manager Maintenance JS – Hostel Management System
// ============================================================

let allRequests = [];
let activeFilter = 'all';
let allRooms = [];

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['manager', 'admin']);
  if (!user) return;

  NavbarUI.init();
  loadMaintenance();
  loadRooms();
  setupFilterTabs();
});

function setupFilterTabs() {
  document.querySelectorAll('#filterTabs .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#filterTabs .filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.filter;
      renderRequests();
    });
  });
}

async function loadRooms() {
  try {
    allRooms = await api.get('/manager/rooms');
    const sel = document.getElementById('maintRoomId');
    sel.innerHTML = '<option value="">No specific room</option>' +
      allRooms.map(r => `<option value="${r.id}">Room ${r.room_number}</option>`).join('');
  } catch (_) {}
}

async function loadMaintenance() {
  try {
    allRequests = await api.get('/manager/maintenance');
    renderRequests();
  } catch (err) {
    document.getElementById('maintList').innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">❌</div>
        <p>Failed to load maintenance requests.</p>
      </div>`;
  }
}

function renderRequests() {
  const container = document.getElementById('maintList');
  let items = allRequests;

  if (activeFilter !== 'all') items = items.filter(r => r.status === activeFilter);

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎉</div>
        <p>No ${activeFilter === 'all' ? '' : activeFilter} requests found.</p>
      </div>`;
    return;
  }

  const priorityColor = { high: 'badge-danger', medium: 'badge-warning', low: 'badge-success' };
  const statusColor = { pending: 'badge-warning', 'in-progress': 'badge-primary', resolved: 'badge-success' };
  const statusIcon = { pending: '⏳', 'in-progress': '🔧', resolved: '✅' };

  container.innerHTML = items.map(r => `
    <div class="card maint-card" style="margin-bottom:16px;">
      <div class="card-body">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
              <span class="badge ${priorityColor[r.priority] || 'badge-secondary'}">${r.priority?.toUpperCase()}</span>
              <span class="badge ${statusColor[r.status] || 'badge-secondary'}">${statusIcon[r.status]} ${r.status?.replace('-', ' ')}</span>
              ${r.room_number ? `<span class="badge" style="background:var(--bg-secondary);color:var(--text-secondary)">🏢 Room ${r.room_number}</span>` : ''}
            </div>
            <h4 style="font-weight:600;margin-bottom:4px;">${escapeHtml(r.title)}</h4>
            ${r.description ? `<p style="font-size:0.87rem;color:var(--text-muted);margin-bottom:4px;">${escapeHtml(r.description)}</p>` : ''}
            <div style="font-size:0.78rem;color:var(--text-muted)">
              ${r.student_name ? `👤 ${r.student_name} · ` : ''}
              📅 ${new Date(r.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            <button class="btn btn-sm btn-ghost" onclick="openEditModal(${JSON.stringify(r).replace(/"/g, '&quot;')})">✏️ Update</button>
            <button class="btn btn-sm btn-danger" onclick="deleteRequest(${r.id})">🗑</button>
          </div>
        </div>
      </div>
    </div>`).join('');
}

function openAddModal() {
  document.getElementById('maintTitle').value = '';
  document.getElementById('maintDesc').value = '';
  document.getElementById('maintPriority').value = 'medium';
  document.getElementById('maintRoomId').value = '';
  document.getElementById('addMaintModal').classList.add('active');
}

async function submitMaintenance() {
  const title = document.getElementById('maintTitle').value.trim();
  const description = document.getElementById('maintDesc').value.trim();
  const priority = document.getElementById('maintPriority').value;
  const room_id = document.getElementById('maintRoomId').value;

  if (!title) return showToast('Title is required.', 'error');
  try {
    await api.post('/manager/maintenance', { title, description, priority, room_id: room_id || null });
    closeModal('addMaintModal');
    showToast('Maintenance request created!', 'success');
    loadMaintenance();
  } catch (err) {
    showToast(err.message || 'Failed to create request.', 'error');
  }
}

function openEditModal(r) {
  document.getElementById('editMaintId').value = r.id;
  document.getElementById('editMaintStatus').value = r.status;
  document.getElementById('editMaintPriority').value = r.priority;
  document.getElementById('editStatusModal').classList.add('active');
}

async function submitStatusUpdate() {
  const id = document.getElementById('editMaintId').value;
  const status = document.getElementById('editMaintStatus').value;
  const priority = document.getElementById('editMaintPriority').value;
  try {
    await api.put(`/manager/maintenance/${id}`, { status, priority });
    closeModal('editStatusModal');
    showToast('Request updated!', 'success');
    loadMaintenance();
  } catch (err) {
    showToast(err.message || 'Failed to update.', 'error');
  }
}

async function deleteRequest(id) {
  if (!confirm('Delete this maintenance request?')) return;
  try {
    await api.delete(`/manager/maintenance/${id}`);
    showToast('Request deleted.', 'success');
    loadMaintenance();
  } catch (err) {
    showToast(err.message || 'Failed to delete.', 'error');
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function showToast(msg, type = 'info') {
  if (window.Toast) window.Toast.show(msg, type);
  else alert(msg);
}
