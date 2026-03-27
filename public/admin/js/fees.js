// ============================================================
// Fee Management JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['admin']);
  if (!user) return;

  renderNavbar();
  NavbarUI.init();
  
  loadFees();
  loadStudentsList();

  document.getElementById('feeForm').addEventListener('submit', handleSaveFee);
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
      <li class="nav-item"><a href="/admin/students.html" class="nav-link">Students</a></li>
      <li class="nav-item"><a href="/admin/fees.html" class="nav-link active">Fees</a></li>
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

async function loadFees() {
  try {
    const fees = await api.get('/admin/fees');
    const filter = document.getElementById('statusFilter').value;
    const tbody = document.getElementById('feeTableBody');
    
    let filtered = fees;
    if (filter !== 'all') filtered = fees.filter(f => f.status === filter);

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;">No fee records found.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(f => `
      <tr class="${f.status === 'pending' ? 'pending-row' : ''}">
        <td>
          <div style="font-weight:700">${f.student_name}</div>
          <div style="font-size:0.8rem;color:var(--text-muted)">${f.student_email}</div>
        </td>
        <td style="font-weight:600">₹${f.amount}</td>
        <td>${f.month} ${f.year}</td>
        <td>${formatDate(f.due_date)}</td>
        <td>
          <span class="badge ${f.status === 'paid' ? 'badge-success' : 'badge-danger'}">
            ${f.status.toUpperCase()}
          </span>
        </td>
        <td style="font-size:0.85rem">${f.paid_date ? formatDate(f.paid_date) : '—'}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="deleteFee(${f.id})">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading fees:', err);
    Toast.error('Failed to load fee records.');
  }
}

async function loadStudentsList() {
  try {
    const students = await api.get('/admin/students');
    const select = document.getElementById('feeStudent');
    select.innerHTML = '<option value="">Select student...</option>' + 
      students.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
  } catch (err) {}
}

async function handleSaveFee(e) {
  e.preventDefault();
  const data = {
    student_id: document.getElementById('feeStudent').value,
    month: document.getElementById('feeMonth').value,
    year: document.getElementById('feeYear').value,
    amount: document.getElementById('feeAmount').value,
    due_date: document.getElementById('feeDueDate').value,
  };

  const btn = document.getElementById('saveFeeBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await api.post('/admin/fees', data);
    Toast.success('Fee record created and notifications sent.');
    Modal.close('feeModal');
    loadFees();
    document.getElementById('feeForm').reset();
  } catch (err) {
    Toast.error(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Record';
  }
}

async function deleteFee(id) {
  if (!confirm('Delete this record?')) return;
  try {
    await api.delete(`/admin/fees/${id}`);
    Toast.success('Record deleted.');
    loadFees();
  } catch (err) {
    Toast.error('Failed to delete record.');
  }
}
