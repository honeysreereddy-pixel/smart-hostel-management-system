// ============================================================
// Student Profile JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['student']);
  if (!user) return;

  NavbarUI.init();
  loadProfile();
});

async function loadProfile() {
  try {
    const data = await api.get('/student/profile');

    // Personal info
    document.getElementById('profName').value = data.name || '';
    document.getElementById('profEmail').value = data.email || '';
    document.getElementById('profPhone').value = data.phone || '';
    document.getElementById('profAddress').value = data.address || '';
    document.getElementById('profJoined').value = data.created_at
      ? new Date(data.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';

    // Room info
    if (data.room_number) {
      document.getElementById('profRoomNum').textContent = data.room_number;
      document.getElementById('profRoomType').textContent = capitalize(data.room_type || '—');
      document.getElementById('profFloor').textContent = data.floor ? `Floor ${data.floor}` : '—';
      document.getElementById('profRent').textContent = data.price_per_month ? `₹${Number(data.price_per_month).toLocaleString()}/month` : '—';
      document.getElementById('profAmenities').textContent = data.amenities || '—';
    } else {
      document.getElementById('profRoomNum').textContent = 'Not Assigned';
      document.getElementById('profRoomType').textContent = '—';
      document.getElementById('profFloor').textContent = '—';
      document.getElementById('profRent').textContent = '—';
      document.getElementById('profAmenities').textContent = '—';
    }

    // Roommates
    const roommatesEl = document.getElementById('roommatesList');
    if (data.roommates && data.roommates.length > 0) {
      roommatesEl.innerHTML = data.roommates.map(rm => `
        <div class="info-row" style="border:0;padding:10px 0;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg, #1565C0, #FF6F00);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:0.9rem;">
              ${rm.name.charAt(0).toUpperCase()}
            </div>
            <span style="font-weight:500">${rm.name}</span>
          </div>
        </div>`).join('');
    } else {
      roommatesEl.innerHTML = `
        <div class="empty-state" style="padding:24px">
          <div class="empty-icon">🏠</div>
          <p>${data.room_number ? 'No roommates in your room.' : 'No room assigned yet.'}</p>
        </div>`;
    }

  } catch (err) {
    console.error('Error loading profile:', err);
    showAlert('Failed to load profile. Please try again.', 'error');
  }
}

async function saveProfile() {
  const name = document.getElementById('profName').value.trim();
  const phone = document.getElementById('profPhone').value.trim();
  const address = document.getElementById('profAddress').value.trim();

  if (!name) return showAlert('Name cannot be empty.', 'error');

  try {
    await api.put('/student/profile', { name, phone, address });
    showAlert('Profile updated successfully!', 'success');
    // Refresh navbar name
    const user = JSON.parse(localStorage.getItem('hms_user') || '{}');
    user.name = name;
    localStorage.setItem('hms_user', JSON.stringify(user));
    const nameEl = document.getElementById('userName');
    if (nameEl) nameEl.textContent = name;
  } catch (err) {
    showAlert(err.message || 'Failed to update profile.', 'error');
  }
}

function showAlert(msg, type = 'info') {
  const el = document.getElementById('profileAlert');
  const color = type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--error)' : 'var(--primary)';
  el.style.display = 'block';
  el.style.padding = '12px 16px';
  el.style.borderRadius = '10px';
  el.style.background = `${color}22`;
  el.style.border = `1px solid ${color}44`;
  el.style.color = color;
  el.style.fontWeight = '500';
  el.textContent = msg;
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}
