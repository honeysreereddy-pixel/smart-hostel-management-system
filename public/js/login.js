// ============================================================
// Login Page – Hostel Management System
// ============================================================

let selectedRole = 'admin';

// Role selection
document.querySelectorAll('.role-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedRole = btn.dataset.role;
  });
});


// If already logged in, redirect
(function checkExistingSession() {
  const user = Auth.getUser();
  const token = Auth.getToken();
  if (user && token) redirectByRole(user.role);
})();

function redirectByRole(role) {
  if (role === 'admin') window.location.href = '/admin/dashboard.html';
  else if (role === 'student') window.location.href = '/student/dashboard.html';
}

// Form submission
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  btn.textContent = '⏳ Signing in…';
  btn.disabled = true;

  try {
    const data = await api.post('/auth/login', { email, password });
    Auth.setSession(data.token, data.user);
    Toast.success(`Welcome, ${data.user.name}! 🎉`);
    setTimeout(() => redirectByRole(data.user.role), 600);
  } catch (err) {
    errEl.textContent = err.message || 'Login failed. Please try again.';
    btn.textContent = '🔐 Sign In';
    btn.disabled = false;
  }
});
