// ============================================================
// Shared Utilities – Hostel Management System
// ============================================================

const API_BASE = '/api';

// --- Auth helpers ---
const Auth = {
  getToken: () => localStorage.getItem('hms_token'),
  getUser: () => JSON.parse(localStorage.getItem('hms_user') || 'null'),
  setSession: (token, user) => {
    localStorage.setItem('hms_token', token);
    localStorage.setItem('hms_user', JSON.stringify(user));
  },
  clearSession: () => {
    localStorage.removeItem('hms_token');
    localStorage.removeItem('hms_user');
  },
  requireAuth: (allowedRoles = []) => {
    const token = Auth.getToken();
    const user = Auth.getUser();
    if (!token || !user) { window.location.href = '/index.html'; return null; }
    if (allowedRoles.length && !allowedRoles.includes(user.role)) {
      window.location.href = '/index.html'; return null;
    }
    return user;
  },
  logout: async () => {
    try { await api.post('/auth/logout'); } catch(e) {}
    Auth.clearSession();
    window.location.href = '/index.html';
  }
};

// --- API fetch wrapper ---
const api = {
  _fetch: async (method, path, body = null) => {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    const token = Auth.getToken();
    if (token) opts.headers['Authorization'] = `Bearer ${token}`;
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(API_BASE + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
  },
  get: (path) => api._fetch('GET', path),
  post: (path, body) => api._fetch('POST', path, body),
  put: (path, body) => api._fetch('PUT', path, body),
  delete: (path) => api._fetch('DELETE', path),
};

// --- Toast notifications ---
const Toast = {
  container: null,
  init: () => {
    if (!Toast.container) {
      Toast.container = document.createElement('div');
      Toast.container.className = 'toast-container';
      document.body.appendChild(Toast.container);
    }
  },
  show: (message, type = 'info', duration = 3500) => {
    Toast.init();
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    Toast.container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100px)'; toast.style.transition = 'all 0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
  },
  success: (msg) => Toast.show(msg, 'success'),
  error: (msg) => Toast.show(msg, 'error'),
  info: (msg) => Toast.show(msg, 'info'),
  warning: (msg) => Toast.show(msg, 'warning'),
};

// --- Modal helpers ---
const Modal = {
  open: (id) => { const el = document.getElementById(id); if(el) el.classList.add('open'); },
  close: (id) => { const el = document.getElementById(id); if(el) el.classList.remove('open'); },
  closeAll: () => document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')),
};

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) Modal.closeAll();
});

// --- Navbar setup ---
const NavbarUI = {
  init: () => {
    const user = Auth.getUser();
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    const userRoleBadge = document.getElementById('userRoleBadge');

    if (user) {
      if (userNameEl) userNameEl.textContent = user.name.split(' ')[0];
      if (userAvatarEl) userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
      if (userRoleBadge) userRoleBadge.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    }

    // Active nav link
    const path = window.location.pathname.replace('/', '');
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href && (href === path || window.location.pathname.includes(href.replace('.html','')))) {
        link.classList.add('active');
      }
    });

    // Hamburger
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    if (hamburger && mobileMenu) {
      hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
    }

    // Logout buttons
    document.querySelectorAll('.logout-btn').forEach(btn => {
      btn.addEventListener('click', Auth.logout);
    });

    // Load notification badge
    NavbarUI.loadNotifCount();
  },
  loadNotifCount: async () => {
    try {
      const token = Auth.getToken();
      if (!token) return;
      const data = await api.get('/notifications/unread-count');
      const badge = document.getElementById('notifCount');
      if (badge) {
        if (data.count > 0) { badge.textContent = data.count; badge.style.display = 'inline'; }
        else badge.style.display = 'none';
      }
    } catch(e) {}
  }
};

// --- Time formatting ---
const formatDate = (str) => {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const timeAgo = (str) => {
  const diff = (Date.now() - new Date(str)) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
};

// --- Search/filter helper ---
const filterTable = (tableId, query) => {
  const rows = document.querySelectorAll(`#${tableId} tbody tr`);
  const q = query.toLowerCase();
  rows.forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
};
