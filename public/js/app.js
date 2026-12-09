/**
 * KAM RECRUIT - Core Application State & Navigation Router
 */
let candidates = [];
let vacancies = [];
let currentUser = null;
let currentSelectedCandidateId = null;
let currentRekapPhase = 'tahap1';
let currentInterviewFilter = 'ALL';
let selectedWaCandidate = null;
let currentWaTemplate = 'undangan';

const AUTH_TOKEN_KEY = 'kam_auth_token';

function getStoredToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

// Wrap native fetch so all /api/v1/* calls carry Bearer token + same-origin cookies
const _origFetch = window.fetch.bind(window);
window.fetch = async function (input, init = {}) {
  const url = typeof input === 'string' ? input : (input && input.url) || '';
  const opts = { ...init };
  if (url.startsWith('/api/v1/') && !url.startsWith('/api/v1/auth/login')) {
    const headers = new Headers(opts.headers || {});
    const token = getStoredToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    opts.headers = headers;
    opts.credentials = opts.credentials || 'same-origin';
  }
  const response = await _origFetch(input, opts);
  if (response.status === 401 && url.startsWith('/api/v1/') && !url.startsWith('/api/v1/auth/login')) {
    setStoredToken('');
    currentUser = null;
    if (typeof showAuthScreen === 'function') showAuthScreen();
  }
  return response;
};

// URL Routing Mapping (HTML5 PushState SPA Router)
const tabToRouteMap = {
  dashboard: '/dashboard',
  pelamar: '/pelamar',
  interview: '/interview',
  rekapitulasi: '/rekapitulasi',
  penyerahan: '/mitra',
  pengguna: '/pengguna'
};

const routeToTabMap = {
  '/': 'dashboard',
  '/login': 'dashboard',
  '/dashboard': 'dashboard',
  '/pelamar': 'pelamar',
  '/interview': 'interview',
  '/jadwal': 'interview',
  '/rekapitulasi': 'rekapitulasi',
  '/penyerahan': 'penyerahan',
  '/mitra': 'penyerahan',
  '/pengguna': 'pengguna'
};

function getTabFromCurrentPath() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  return routeToTabMap[path] || 'dashboard';
}

// Tab Switcher Router (Apple HIG Seamless Segmented Control)
function switchTab(tabId, updateHistory = true) {
  if (currentUser && currentUser.role !== 'Staf HRD' && !['dashboard', 'rekapitulasi'].includes(tabId)) {
    tabId = 'dashboard';
  }
  const nav = document.getElementById('sidebar-nav');
  if (nav && !nav.classList.contains('hidden') && window.innerWidth < 1024) {
    nav.classList.add('hidden');
  }

  const tabs = ['dashboard', 'pelamar', 'interview', 'rekapitulasi', 'penyerahan', 'pengguna'];
  tabs.forEach(t => {
    const section = document.getElementById(`tab-${t}`);
    const navBtn = document.getElementById(`nav-${t}`);
    const mobileBtn = document.getElementById(`mobile-nav-${t}`);

    if (section) section.classList.add('hidden');
    if (navBtn) {
      navBtn.classList.remove('bg-blue-900', 'text-white', 'shadow-xs');
      navBtn.classList.add('text-slate-600', 'hover:bg-slate-100');
    }
    if (mobileBtn) {
      mobileBtn.classList.remove('text-blue-900', 'font-bold');
      mobileBtn.classList.add('text-slate-400');
    }
  });

  const activeSection = document.getElementById(`tab-${tabId}`);
  const activeNav = document.getElementById(`nav-${tabId}`);
  const activeMobile = document.getElementById(`mobile-nav-${tabId}`);

  if (activeSection) activeSection.classList.remove('hidden');
  if (activeNav) {
    activeNav.classList.remove('text-slate-600', 'hover:bg-slate-100');
    activeNav.classList.add('bg-blue-900', 'text-white', 'shadow-xs');
  }
  if (activeMobile) {
    activeMobile.classList.remove('text-slate-400');
    activeMobile.classList.add('text-blue-900', 'font-bold');
  }

  // Update browser URL route dynamically
  if (updateHistory) {
    const targetUrl = tabToRouteMap[tabId] || '/dashboard';
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({ tab: tabId }, '', targetUrl);
    }
  }

  if (tabId === 'dashboard') {
    if (typeof fetchDashboardMetrics === 'function') fetchDashboardMetrics();
    if (typeof fetchVacancies === 'function') fetchVacancies();
    if (typeof loadMonthlyRecruitmentChart === 'function') loadMonthlyRecruitmentChart();
  }
  if (tabId === 'pelamar' && typeof renderCandidateTable === 'function') renderCandidateTable();
  if (tabId === 'interview' && typeof renderInterviewCards === 'function') renderInterviewCards();
  if (tabId === 'rekapitulasi' && typeof setRekapPhase === 'function') setRekapPhase('tahap1');
  if (tabId === 'penyerahan') {
    if (typeof renderMitraVacanciesTable === 'function') renderMitraVacanciesTable();
    if (typeof renderThirdPartyGrid === 'function') renderThirdPartyGrid();
  }
  if (tabId === 'pengguna' && typeof fetchUsers === 'function') {
    fetchUsers();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Browser Navigation Popstate Listener (Handle Back & Forward buttons)
window.addEventListener('popstate', () => {
  const currentTab = getTabFromCurrentPath();
  switchTab(currentTab, false);
});

function toggleMobileMenu() {
  const nav = document.getElementById('sidebar-nav');
  if (nav) {
    nav.classList.toggle('hidden');
  }
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-msg');
  const toastIcon = document.getElementById('toast-icon');

  if (!toast || !toastMsg || !toastIcon) return;

  toastMsg.textContent = msg;
  if (isError) {
    toastIcon.className = 'w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white';
    toastIcon.textContent = '✕';
  } else {
    toastIcon.className = 'w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white';
    toastIcon.textContent = '✓';
  }

  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3500);
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

/**
 * Setup non-strict modal dismiss behavior:
 * Closes modal when clicking anywhere on the backdrop outside the modal dialog,
 * or when the user presses the Escape key.
 */
let modalBackdropInitialized = false;
function setupModalBackdropDismiss() {
  if (modalBackdropInitialized) return;
  modalBackdropInitialized = true;

  // Delegate click on any modal backdrop
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (el && el.id && el.id.startsWith('modal-') && el.classList.contains('fixed') && !el.classList.contains('hidden')) {
      closeModal(el.id);
    }
  });

  // Support closing open modal with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModals = document.querySelectorAll('.fixed.inset-0[id^="modal-"]:not(.hidden)');
      if (openModals.length > 0) {
        const topModal = openModals[openModals.length - 1];
        closeModal(topModal.id);
      }
    }
  });
}
setupModalBackdropDismiss();

function persistCandidates() {
  try {
    localStorage.setItem('kam_candidates_db', JSON.stringify(candidates));
  } catch (e) {
    console.warn('Gagal menyimpan ke LocalStorage:', e);
  }
}

function loadPersistedCandidates() {
  try {
    const raw = localStorage.getItem('kam_candidates_db');
    if (raw) {
      candidates = JSON.parse(raw);
      return true;
    }
  } catch (e) {
    console.warn('Gagal membaca LocalStorage:', e);
  }
  return false;
}

function resetSimulationData() {
  localStorage.removeItem('kam_candidates_db');
  showToast('Memuat ulang dataset kandidat asli dari server...');
  setTimeout(() => location.reload(), 800);
}

/**
 * Shared Reusable Pagination Component & Configuration
 */
const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
const pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS;
window.DEFAULT_PAGE_SIZE_OPTIONS = DEFAULT_PAGE_SIZE_OPTIONS;
window.pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS;

function renderPaginationBar({
  containerId,
  totalItems,
  currentPage,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'data'
}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (totalItems <= 0) {
    container.innerHTML = '';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (validPage - 1) * pageSize + 1;
  const endItem = Math.min(validPage * pageSize, totalItems);

  // Generate numbered buttons (up to 5 buttons centered on validPage)
  let pageButtonsHtml = '';
  const maxButtons = 5;
  let startPage = Math.max(1, validPage - Math.floor(maxButtons / 2));
  let endPage = Math.min(totalPages, startPage + maxButtons - 1);
  if (endPage - startPage + 1 < maxButtons) {
    startPage = Math.max(1, endPage - maxButtons + 1);
  }

  for (let p = startPage; p <= endPage; p++) {
    const isActive = p === validPage;
    pageButtonsHtml += `
      <button onclick="${onPageChange}(${p})"
        class="w-8 h-8 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer ${isActive
        ? 'bg-blue-900 text-white shadow-xs'
        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
      }">
        ${p}
      </button>
    `;
  }

  const prevDisabled = validPage <= 1
    ? 'disabled class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 font-bold text-xs cursor-not-allowed opacity-50 flex items-center gap-1.5"'
    : `class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer transition shadow-2xs flex items-center gap-1.5" onclick="${onPageChange}(${validPage - 1})"`;

  const nextDisabled = validPage >= totalPages
    ? 'disabled class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 font-bold text-xs cursor-not-allowed opacity-50 flex items-center gap-1.5"'
    : `class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer transition shadow-2xs flex items-center gap-1.5" onclick="${onPageChange}(${validPage + 1})"`;

  let pageSizeSelectHtml = '';
  if (pageSizeOptions && pageSizeOptions.length > 0) {
    pageSizeSelectHtml = `
      <div class="flex items-center space-x-1.5 text-xs text-slate-500">
        <span>Baris:</span>
        <select onchange="${onPageSizeChange}(this.value)" class="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-900 cursor-pointer">
          ${pageSizeOptions.map(opt => `<option value="${opt}" ${opt === pageSize ? 'selected' : ''}>${opt}</option>`).join('')}
        </select>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-3 w-full text-xs">
      <div class="flex items-center space-x-3 text-slate-500">
        <span>Menampilkan <strong>${startItem} - ${endItem}</strong> dari <strong>${totalItems}</strong> ${itemLabel}</span>
        ${pageSizeSelectHtml ? `<span class="h-3 w-px bg-slate-200 hidden sm:inline-block"></span>` : ''}
        ${pageSizeSelectHtml}
      </div>
      <div class="inline-flex items-center space-x-1.5">
        <button ${prevDisabled}>
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          <span>Prev</span>
        </button>
        <div class="flex items-center space-x-1">
          ${pageButtonsHtml}
        </div>
        <button ${nextDisabled}>
          <span>Next</span>
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  `;
}

function applyRoleUi(user) {
  const nameEl = document.getElementById('header-user-name');
  const roleEl = document.getElementById('header-user-role');
  const avatarEl = document.getElementById('header-user-avatar');
  const menuNameEl = document.getElementById('menu-user-name');
  const menuRoleEl = document.getElementById('menu-user-role');
  const roleLabel = `${user.role} · ${user.position_title || ''}`.replace(/ · $/, '');
  if (nameEl) nameEl.textContent = user.full_name;
  if (roleEl) roleEl.textContent = roleLabel;
  if (menuNameEl) menuNameEl.textContent = user.full_name;
  if (menuRoleEl) menuRoleEl.textContent = roleLabel;
  if (avatarEl) {
    const initials = user.full_name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0].toUpperCase())
      .join('');
    avatarEl.textContent = initials || 'KR';
  }

  const isHrd = user.role === 'Staf HRD';
  document.querySelectorAll('[data-role-hrd="true"]').forEach(el => {
    el.classList.toggle('hidden', !isHrd);
  });
}

function hideAuthBootSplash() {
  const splashEl = document.getElementById('auth-boot-splash');
  if (splashEl) splashEl.classList.add('hidden');
}

function showAuthScreen(errorMsg = '') {
  hideAuthBootSplash();
  const authEl = document.getElementById('auth-screen');
  const appEl = document.getElementById('app-protected-wrapper');
  const mobileNav = document.getElementById('mobile-bottom-nav');
  if (authEl) authEl.classList.remove('hidden');
  if (appEl) appEl.classList.add('hidden');
  if (mobileNav) mobileNav.classList.add('hidden');
  const errBox = document.getElementById('login-error-box');
  if (errBox) {
    if (errorMsg) {
      errBox.textContent = errorMsg;
      errBox.classList.remove('hidden');
    } else {
      errBox.classList.add('hidden');
    }
  }
}

function hideAuthScreen() {
  hideAuthBootSplash();
  const authEl = document.getElementById('auth-screen');
  const appEl = document.getElementById('app-protected-wrapper');
  const mobileNav = document.getElementById('mobile-bottom-nav');
  if (authEl) authEl.classList.add('hidden');
  if (appEl) appEl.classList.remove('hidden');
  if (mobileNav) mobileNav.classList.remove('hidden');
}

function toggleLoginPassword() {
  const inp = document.getElementById('login-password');
  const btn = document.getElementById('btn-toggle-pwd');
  if (!inp || !btn) return;
  if (inp.type === 'password') {
    inp.type = 'text';
    btn.textContent = 'Tutup';
  } else {
    inp.type = 'password';
    btn.textContent = 'Lihat';
  }
}

function fillDemoCredentials(username, password) {
  const u = document.getElementById('login-username');
  const p = document.getElementById('login-password');
  if (u) u.value = username;
  if (p) p.value = password;
}

async function submitLoginForm(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error-box');
  const btn = document.getElementById('btn-login-submit');
  if (errBox) errBox.classList.add('hidden');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
  }

  try {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal masuk ke sistem.');
    }
    setStoredToken(json.token);
    currentUser = json.user;
    applyRoleUi(currentUser);
    hideAuthScreen();
    await initDynamicApp();
    showToast(`Selamat datang, ${currentUser.full_name}`);
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Masuk ke Aplikasi';
    }
  }
}

function toggleProfileMenu() {
  const menu = document.getElementById('header-profile-menu');
  const btn = document.getElementById('btn-user-menu');
  if (!menu) return;
  const isHidden = menu.classList.toggle('hidden');
  if (btn) btn.setAttribute('aria-expanded', String(!isHidden));
}

function closeProfileMenu() {
  const menu = document.getElementById('header-profile-menu');
  const btn = document.getElementById('btn-user-menu');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

document.addEventListener('click', (event) => {
  const wrapper = document.getElementById('header-profile-wrapper');
  if (wrapper && !wrapper.contains(event.target)) {
    closeProfileMenu();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeProfileMenu();
  }
});

async function logoutUser() {
  closeProfileMenu();
  try {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } catch {
    // ignore network errors
  }
  setStoredToken('');
  currentUser = null;
  candidates = [];
  showAuthScreen();
}

async function bootstrapAuthAndApp() {
  try {
    const res = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
    const json = await res.json();
    if (res.ok && json.success && json.user) {
      currentUser = json.user;
      applyRoleUi(currentUser);
      hideAuthScreen();
      await initDynamicApp();
      return;
    }
  } catch {
    // fallback to auth screen
  }
  showAuthScreen();
}

async function initDynamicApp() {
  try {
    if (currentUser && currentUser.role === 'Staf HRD') {
      await fetchApplicants();
    }
    await fetchDashboardMetrics();
    await fetchVacancies();
    if (typeof loadMonthlyRecruitmentChart === 'function') {
      await loadMonthlyRecruitmentChart();
    }

    // Determine initial route from URL bar
    const initialTab = getTabFromCurrentPath();
    switchTab(initialTab, false);
  } catch (err) {
    console.warn('Dynamic initialization fallback error:', err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  bootstrapAuthAndApp();
});
