// ============================================================
// Manager Dashboard JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['manager', 'admin']);
  if (!user) return;

  NavbarUI.init();

  // Set welcome name
  const welcomeEl = document.getElementById('welcomeName');
  if (welcomeEl && user.name) welcomeEl.textContent = user.name.split(' ')[0];

  loadManagerStats();
});

async function loadManagerStats() {
  try {
    const data = await api.get('/manager/stats');

    document.getElementById('mgrTotalRooms').textContent = data.total_rooms || 0;
    document.getElementById('mgrTotalStudents').textContent = data.total_students || 0;
    document.getElementById('mgrPendingMaint').textContent = data.pending_maintenance || 0;

    const rooms = data.rooms || [];
    const container = document.getElementById('occupancyList');

    if (!rooms.length) {
      container.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1">No room data available.</p>';
    } else {
      container.innerHTML = rooms.map(r => {
        const percent = r.capacity > 0 ? Math.round((r.occupied / r.capacity) * 100) : 0;
        let colorClass = 'low';
        if (percent > 80) colorClass = 'high';
        else if (percent > 40) colorClass = 'med';

        return `
          <div style="background:var(--bg-secondary);border-radius:12px;padding:14px;text-align:center;border:1px solid var(--border)">
            <div style="font-weight:700;margin-bottom:4px;font-size:0.95rem">Room ${r.room_number}</div>
            <div style="font-size:0.73rem;color:var(--text-muted);margin-bottom:8px">${r.occupied}/${r.capacity} Seats</div>
            <div class="occupancy-bar">
              <div class="occupancy-fill ${colorClass}" style="width:${percent}%"></div>
            </div>
          </div>`;
      }).join('');
    }

  } catch (err) {
    console.error('Error loading manager stats:', err);
  }
}
