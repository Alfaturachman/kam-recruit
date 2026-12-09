/**
 * KAM RECRUIT - User & RBAC Management Module (tab-pengguna)
 */
let systemUsers = [];

async function fetchUsers() {
  try {
    const res = await fetch('/api/v1/users');
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal memuat daftar pengguna');
    }
    systemUsers = json.data || [];
    updateUserStats();
    renderUsersTable();
  } catch (err) {
    console.warn('[USERS FETCH ERROR]', err);
    if (typeof showToast === 'function') showToast(err.message, true);
  }
}

function updateUserStats() {
  const totalEl = document.getElementById('user-stat-total');
  const hrdEl = document.getElementById('user-stat-hrd');
  const pimpEl = document.getElementById('user-stat-pimpinan');
  if (totalEl) totalEl.textContent = systemUsers.length;
  if (hrdEl) hrdEl.textContent = systemUsers.filter(u => u.role === 'Staf HRD').length;
  if (pimpEl) pimpEl.textContent = systemUsers.filter(u => u.role === 'Pimpinan').length;
}

function renderUsersTable() {
  const tbody = document.getElementById('users-table-body');
  if (!tbody) return;

  const q = (document.getElementById('search-users')?.value || '').toLowerCase();
  const roleFilter = document.getElementById('filter-user-role')?.value || '';

  const filtered = systemUsers.filter(u => {
    const matchText =
      u.full_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.position_title || '').toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchText && matchRole;
  });

  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">Tidak ada akun pengguna yang sesuai kriteria.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map((u, idx) => {
      const roleBadge =
        u.role === 'Staf HRD'
          ? 'bg-blue-50 text-blue-800 border-blue-200'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200';
      const statusBadge = u.is_active
        ? '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">Aktif</span>'
        : '<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-semibold text-[11px]">Nonaktif</span>';
      const isSelf = typeof currentUser !== 'undefined' && currentUser && currentUser.id === u.id;

      return `
        <tr class="hover:bg-slate-50/70 transition">
          <td class="px-4 py-3 text-slate-500 font-mono">${idx + 1}</td>
          <td class="px-4 py-3">
            <div class="font-bold text-slate-900">${u.full_name} ${isSelf ? '<span class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">Anda</span>' : ''}</div>
            <div class="text-[11px] text-slate-400">${u.email || '-'}</div>
          </td>
          <td class="px-4 py-3 font-mono font-semibold text-slate-700">${u.username}</td>
          <td class="px-4 py-3 text-slate-600">${u.position_title || '-'}</td>
          <td class="px-4 py-3">
            <span class="px-2.5 py-0.5 rounded-full border font-bold text-[11px] ${roleBadge}">${u.role}</span>
          </td>
          <td class="px-4 py-3">${statusBadge}</td>
          <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
            <button onclick="openEditUserModal(${u.id})"
              class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer">
              Edit
            </button>
            ${isSelf ? '' : `<button onclick="deleteSystemUser(${u.id}, '${u.full_name.replace(/'/g, "\\'")}')"
              class="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-[11px] cursor-pointer">
              Hapus
            </button>`}
          </td>
        </tr>
      `;
    })
    .join('');
}

function openAddUserModal() {
  document.getElementById('modal-user-title').textContent = 'Tambah Pengguna Baru';
  document.getElementById('u-id').value = '';
  const uname = document.getElementById('u-username');
  uname.value = '';
  uname.disabled = false;
  uname.classList.remove('bg-slate-100');
  document.getElementById('u-fullname').value = '';
  document.getElementById('u-role').value = 'Staf HRD';
  document.getElementById('u-position').value = '';
  document.getElementById('u-email').value = '';
  const pwd = document.getElementById('u-password');
  pwd.value = '';
  pwd.required = true;
  document.getElementById('u-password-label').textContent = 'Password *';
  document.getElementById('u-active').checked = true;
  document.getElementById('modal-user').classList.remove('hidden');
}

function openEditUserModal(id) {
  const user = systemUsers.find(u => u.id === id);
  if (!user) return;
  document.getElementById('modal-user-title').textContent = `Edit Pengguna: ${user.username}`;
  document.getElementById('u-id').value = user.id;
  const uname = document.getElementById('u-username');
  uname.value = user.username;
  uname.disabled = true;
  uname.classList.add('bg-slate-100');
  document.getElementById('u-fullname').value = user.full_name;
  document.getElementById('u-role').value = user.role;
  document.getElementById('u-position').value = user.position_title || '';
  document.getElementById('u-email').value = user.email || '';
  const pwd = document.getElementById('u-password');
  pwd.value = '';
  pwd.required = false;
  document.getElementById('u-password-label').textContent = 'Password Baru (Opsional)';
  document.getElementById('u-active').checked = Boolean(user.is_active);
  document.getElementById('modal-user').classList.remove('hidden');
}

async function submitUserForm(e) {
  e.preventDefault();
  const id = document.getElementById('u-id').value;
  const payload = {
    username: document.getElementById('u-username').value.trim(),
    full_name: document.getElementById('u-fullname').value.trim(),
    role: document.getElementById('u-role').value,
    position_title: document.getElementById('u-position').value.trim(),
    email: document.getElementById('u-email').value.trim(),
    is_active: document.getElementById('u-active').checked
  };
  const pwd = document.getElementById('u-password').value;
  if (pwd) payload.password = pwd;

  try {
    const url = id ? `/api/v1/users/${id}` : '/api/v1/users';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal menyimpan data pengguna');
    }
    closeModal('modal-user');
    showToast(json.message || 'Data pengguna tersimpan.');
    await fetchUsers();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deleteSystemUser(id, name) {
  if (!confirm(`Hapus akun pengguna "${name}" dari sistem?`)) return;
  try {
    const res = await fetch(`/api/v1/users/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Gagal menghapus pengguna');
    }
    showToast(json.message);
    await fetchUsers();
  } catch (err) {
    showToast(err.message, true);
  }
}
