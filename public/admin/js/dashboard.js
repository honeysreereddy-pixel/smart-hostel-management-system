// ============================================================
// Admin Dashboard JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  // Protect route
  const user = Auth.requireAuth(['admin']);
  if (!user) return;

  // Initialize UI
  NavbarUI.init();
  loadStats();
  loadNotifications();
  document.getElementById('readAllNotifs')?.addEventListener('click', markAllRead);
});

async function loadStats() {
  try {
    const data = await api.get('/admin/stats');
    
    document.getElementById('statStudents').textContent = data.total_students || 0;
    document.getElementById('statRooms').textContent = data.total_rooms || 0;
    document.getElementById('statOccupied').textContent = data.occupied_rooms || 0;
    document.getElementById('statPendingFees').textContent = data.pending_fees || 0;
  } catch (err) {
    console.error('Error loading stats:', err);
    Toast.error('Failed to load dashboard statistics.');
  }
}

async function loadNotifications() {
  try {
    const notifs = await api.get('/notifications');
    const container = document.getElementById('recentNotifs');
    
    if (!notifs.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎉</div>
          <p>No new notifications.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = notifs.slice(0, 5).map(n => `
      <div class="notif-item ${!n.is_read ? 'unread' : ''}">
        <div class="notif-dot ${!n.is_read ? 'unread' : 'read'}"></div>
        <div class="notif-icon ${n.type}">
          ${getNotifIcon(n.type)}
        </div>
        <div class="notif-content">
          <div class="notif-msg">${n.message}</div>
          <div class="notif-time">${timeAgo(n.created_at)}</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading notifications:', err);
    document.getElementById('recentNotifs').innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">❌</div>
        <p>Could not load notifications.</p>
      </div>
    `;
  }
}

function getNotifIcon(type) {
  switch(type) {
    case 'fee': return '💳';
    case 'room': return '🏢';
    case 'general': return '📢';
    default: return '🔔';
  }
}

async function openBroadcastModal() {
  document.getElementById('bcMessage').value = '';
  document.getElementById('broadcastModal').classList.add('active');
  
  const select = document.getElementById('bcTargetRole');
  select.innerHTML = '<option value="all">Loading options...</option>';

  try {
    const students = await api.get('/admin/students');
    select.innerHTML = `
      <option value="all">Everyone (All Users)</option>
      <option value="student">All Students</option>
      <option value="admin">Admins Only</option>
      <optgroup label="Specific Student">
        ${students.map(s => `<option value="user_${s.id}">${s.name} (${s.email})</option>`).join('')}
      </optgroup>
    `;
  } catch (err) {
    select.innerHTML = `
      <option value="all">Everyone (All Users)</option>
      <option value="student">All Students</option>
      <option value="admin">Admins Only</option>
    `;
  }
}

async function sendBroadcast() {
  const message = document.getElementById('bcMessage').value.trim();
  const target = document.getElementById('bcTargetRole').value;
  if (!message) {
    if (window.Toast) Toast.error('Please enter a message.');
    return;
  }
  
  const payload = { message };
  if (target.startsWith('user_')) {
    payload.target_user_id = target.split('_')[1];
  } else {
    payload.target_role = target;
  }

  try {
    await api.post('/admin/broadcast', payload);
    document.getElementById('broadcastModal').classList.remove('active');
    if (window.Toast) Toast.success('Notification sent!');
    loadNotifications();
  } catch (err) {
    if (window.Toast) Toast.error(err.message || 'Failed to send notification.');
  }
}

async function openAllNotifsModal() {
  Modal.open('allNotifsModal');
  const container = document.getElementById('allNotifsList');
  container.innerHTML = '<div class="empty-state"><div class="empty-icon">⏳</div><p>Loading...</p></div>';
  try {
    const notifs = await api.get('/notifications');
    if (!notifs.length) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">🎉</div><p>No notifications.</p></div>';
      return;
    }
    container.innerHTML = notifs.map(n => `
      <div class="notif-item ${!n.is_read ? 'unread' : ''}">
        <div class="notif-dot ${!n.is_read ? 'unread' : 'read'}"></div>
        <div class="notif-icon ${n.type}">${getNotifIcon(n.type)}</div>
        <div class="notif-content">
          <div class="notif-msg">${n.message}</div>
          <div class="notif-time">${timeAgo(n.created_at)}</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">❌</div><p>Failed to load.</p></div>';
  }
}

async function markAllRead(e) {
  e.preventDefault();
  try {
    await api.put('/notifications/read-all');
    loadNotifications();
    NavbarUI.loadNotifCount();
    if (window.Toast) Toast.success('All marked as read.');
  } catch (err) {
    if (window.Toast) Toast.error('Failed to mark all as read.');
  }
}
