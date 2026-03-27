// ============================================================
// Student Dashboard JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['student']);
  if (!user) return;

  NavbarUI.init();
  document.getElementById('welcomeName').textContent = user.name.split(' ')[0];
  
  loadProfile();
  loadNotifications();

  document.getElementById('readAllNotifs')?.addEventListener('click', markAllRead);
});

async function loadProfile() {
  try {
    const data = await api.get('/student/profile');
    
    // Stats
    document.getElementById('dispRoom').textContent = data.room_id ? '#' + data.room_number : 'None';
    document.getElementById('dispRoommates').textContent = data.roommates ? data.roommates.length : 0;
    
    const fee = data.current_fee;
    const feeEl = document.getElementById('dispFeeStatus');
    if (fee) {
      feeEl.textContent = fee.status.toUpperCase();
      feeEl.parentElement.parentElement.classList.add(fee.status === 'paid' ? 'green' : 'orange');
    } else {
      feeEl.textContent = 'NO RECORD';
    }

    // Details
    if (data.room_id) {
      document.getElementById('valRoomNumber').textContent = data.room_number;
      document.getElementById('valRoomType').textContent = data.room_type;
      document.getElementById('valFloor').textContent = data.floor;
      document.getElementById('valAmenities').textContent = data.amenities || 'Standard';
    }
  } catch (err) {
    console.error('Error loading profile:', err);
  }
}

async function loadNotifications() {
  try {
    const notifs = await api.get('/notifications');
    const container = document.getElementById('studentNotifs');
    
    if (!notifs.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">🎉</div><p>No notifications.</p></div>`;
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
  } catch (err) {}
}

async function markAllRead(e) {
  e.preventDefault();
  try {
    await api.put('/notifications/read-all');
    loadNotifications();
    NavbarUI.loadNotifCount();
    Toast.success('All marked as read.');
  } catch (err) {}
}

function getNotifIcon(type) {
  switch(type) {
    case 'fee': return '💳';
    case 'room': return '🏢';
    case 'general': return '📢';
    default: return '🔔';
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
