// ============================================================
// Student Fees JS – Hostel Management System
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.requireAuth(['student']);
  if (!user) return;

  NavbarUI.init();
  loadFees();
});

async function loadFees() {
  try {
    const fees = await api.get('/student/fees');
    const tbody = document.getElementById('feeTableBody');

    // Compute summary stats
    const paid = fees.filter(f => f.status === 'paid');
    const pending = fees.filter(f => f.status === 'pending');
    const totalPaid = paid.reduce((sum, f) => sum + Number(f.amount), 0);

    const statPaidEl = document.getElementById('statPaid');
    const statPendingEl = document.getElementById('statPending');
    const statTotalEl = document.getElementById('statTotal');
    if (statPaidEl) statPaidEl.textContent = paid.length;
    if (statPendingEl) statPendingEl.textContent = pending.length;
    if (statTotalEl) statTotalEl.textContent = `₹${totalPaid.toLocaleString()}`;

    if (!fees.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:40px;">No fee records found.</td></tr>`;
      return;
    }

    tbody.innerHTML = fees.map(f => `
      <tr>
        <td style="font-weight:700">${f.month} ${f.year}</td>
        <td style="font-weight:600">₹${Number(f.amount).toLocaleString()}</td>
        <td>${formatDate(f.due_date)}</td>
        <td>
          ${f.status === 'paid' ? 
            `<span class="badge badge-success">✅ PAID</span>` : 
            `<button class="btn btn-primary" style="padding:4px 12px; font-size:0.85rem;" onclick="payFee(${f.id}, ${f.amount}, this)">Pay Now</button>`
          }
        </td>
        <td>${f.paid_date ? formatDate(f.paid_date) : '—'}</td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading fees:', err);
    if (window.Toast) Toast.error('Failed to load fee records.');
  }
}

window.payFee = async function(feeId, amount, btnEl) {
  if (!confirm(`Are you sure you want to pay ₹${amount.toLocaleString()} for this fee?`)) return;
  
  const originalText = btnEl.textContent;
  btnEl.textContent = '⏳ Processing...';
  btnEl.disabled = true;

  try {
    await api.put(`/student/fees/${feeId}/pay`);
    if (window.Toast) Toast.success('Payment successful! 🎉');
    loadFees(); // Reload table
  } catch (err) {
    console.error(err);
    if (window.Toast) Toast.error(err.message || 'Payment failed.');
    btnEl.textContent = originalText;
    btnEl.disabled = false;
  }
};
