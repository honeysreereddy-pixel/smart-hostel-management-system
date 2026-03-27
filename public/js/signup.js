// ============================================================
// Signup Page – Hostel Management System
// ============================================================

document.getElementById('signupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('signupBtn');
  const errEl = document.getElementById('signupError');
  errEl.textContent = '';

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();
  const password = document.getElementById('password').value;

  btn.textContent = '⏳ Creating Account…';
  btn.disabled = true;

  try {
    const data = await api.post('/auth/register', { name, email, phone, address, password });
    Toast.success(`Account created! Please sign in.`);
    setTimeout(() => window.location.href = '/index.html', 1500);
  } catch (err) {
    errEl.textContent = err.message || 'Registration failed. Please try again.';
    btn.textContent = '🚀 Sign Up';
    btn.disabled = false;
  }
});
