let pendingDeleteVacId = null;

let mitraVacanciesPage = 1;
let mitraVacanciesPageSize = 5;
let currentMitraVacanciesList = [];

function filterMitraVacancies() {
  const q = (document.getElementById('search-mitra-input')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('filter-mitra-status')?.value || 'ALL';

  mitraVacanciesPage = 1;

  const filtered = (vacancies || []).filter(v => {
    const matchQ = !q || (v.position_title && v.position_title.toLowerCase().includes(q)) || 
                          (v.partner_name && v.partner_name.toLowerCase().includes(q)) || 
                          (v.target_city && v.target_city.toLowerCase().includes(q));
    const matchStatus = statusFilter === 'ALL' || v.status === statusFilter;
    return matchQ && matchStatus;
  });

  renderMitraVacanciesTable(filtered);
}

function renderMitraVacanciesTable(items = null) {
  currentMitraVacanciesList = items !== null ? items : (vacancies || []);
  const data = currentMitraVacanciesList;
  const tbody = document.getElementById('mitra-vacancies-tbody');
  
  const allVac = vacancies || [];
  const totalPos = allVac.length;
  const totalQuota = allVac.reduce((sum, v) => sum + (parseInt(v.quota, 10) || 0), 0);
  const totalFilled = allVac.reduce((sum, v) => sum + (parseInt(v.passed_hrd, 10) || 0), 0);
  const fillRate = totalQuota > 0 ? ((totalFilled / totalQuota) * 100).toFixed(1) : '0.0';

  const elPos = document.getElementById('mitra-kpi-total-pos');
  if (elPos) elPos.textContent = `${totalPos} Lowongan`;

  const elQuota = document.getElementById('mitra-kpi-total-quota');
  if (elQuota) elQuota.textContent = `${totalQuota} Posisi`;

  const elFilled = document.getElementById('mitra-kpi-total-filled');
  if (elFilled) elFilled.textContent = `${totalFilled} Orang`;

  const elRate = document.getElementById('mitra-kpi-fill-rate');
  if (elRate) elRate.textContent = `${fillRate}%`;

  if (!tbody) return;
  tbody.innerHTML = '';

  const paginationContainer = document.getElementById('mitra-vacancies-pagination');

  if (data.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="p-8 text-center text-slate-400">
          <div class="max-w-xs mx-auto space-y-2">
            <svg class="w-8 h-8 mx-auto text-slate-300" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
            </svg>
            <p class="font-bold text-slate-600">Tidak ada data permintaan mitra</p>
            <p class="text-[11px] text-slate-400">Silakan sesuaikan filter pencarian atau klik "+ Tambah Permintaan Mitra".</p>
          </div>
        </td>
      </tr>
    `;
    if (paginationContainer) paginationContainer.innerHTML = '';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(data.length / mitraVacanciesPageSize));
  if (mitraVacanciesPage > totalPages) mitraVacanciesPage = totalPages;
  const startIndex = (mitraVacanciesPage - 1) * mitraVacanciesPageSize;
  const pageItems = data.slice(startIndex, startIndex + mitraVacanciesPageSize);

  pageItems.forEach((v, idx) => {
    const quotaVal = parseInt(v.quota, 10) || 10;
    const filledVal = parseInt(v.passed_hrd, 10) || 0;
    const pct = Math.min(100, Math.round((filledVal / quotaVal) * 100));

    let statusClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (v.status === 'Ditutup') {
      statusClass = 'bg-amber-50 text-amber-700 border-amber-200';
    } else if (v.status === 'Arsip') {
      statusClass = 'bg-slate-100 text-slate-600 border-slate-200';
    }

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50/80 transition group';
    tr.innerHTML = `
      <td class="py-3.5 px-4">
        <div class="flex items-center space-x-2.5">
          <span class="w-5 text-[10px] font-bold text-slate-400">${startIndex + idx + 1}.</span>
          <div>
            <span class="font-bold text-slate-900 group-hover:text-blue-900 transition block text-xs">${v.position_title}</span>
            <span class="inline-flex items-center gap-1 text-[10px] text-slate-500 font-medium">
              <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${v.target_city || 'Semarang'}</span>
            </span>
          </div>
        </div>
      </td>

      <td class="py-3.5 px-4 font-bold text-slate-800">
        <div class="flex items-center space-x-1.5">
          <span>${v.partner_name}</span>
        </div>
      </td>

      <td class="py-3.5 px-4">
        <div class="text-[11px] text-slate-600 space-y-0.5">
          <span class="font-semibold block">Maks ${v.max_age || 30} Thn</span>
          <span class="text-slate-400 text-[10px]">Min. ${v.min_education || 'SMA/SMK'}</span>
        </div>
      </td>

      <td class="py-3.5 px-4">
        <div class="space-y-1 max-w-[130px]">
          <div class="flex justify-between items-center text-[10px] font-bold">
            <span class="text-slate-700">${filledVal} / ${quotaVal} Org</span>
            <span class="${pct >= 100 ? 'text-emerald-700' : 'text-blue-900'}">${pct}%</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div class="${pct >= 100 ? 'bg-emerald-500' : 'bg-blue-900'} h-1.5 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
          </div>
        </div>
      </td>

      <td class="py-3.5 px-4 text-center">
        <button onclick="quickToggleVacancyStatus(${v.id}, '${v.status || 'Dibuka'}')" title="Klik untuk mengubah status cepat"
          class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer hover:opacity-85 ${statusClass}">
          <span class="w-1.5 h-1.5 rounded-full mr-1.5 ${v.status === 'Dibuka' ? 'bg-emerald-600' : v.status === 'Ditutup' ? 'bg-amber-600' : 'bg-slate-500'}"></span>
          <span>${v.status || 'Dibuka'}</span>
        </button>
      </td>

      <td class="py-3.5 px-4 text-right">
        <div class="inline-flex items-center space-x-1.5">
          <button onclick="downloadMitraExcel(${v.id}, '${(v.position_title || '').replace(/'/g, "\\'")}', '${(v.partner_name || '').replace(/'/g, "\\'")}')" title="Unduh Rekap Excel (.xlsx) Kandidat Lolos HRD"
            class="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] inline-flex items-center space-x-1 transition cursor-pointer whitespace-nowrap">
            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Rekap .xlsx (${filledVal})</span>
          </button>

          <button onclick="openEditVacancyModal(${v.id})" title="Edit Permintaan Mitra"
            class="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:text-blue-900 hover:border-blue-200 text-slate-600 transition cursor-pointer">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>

          <button onclick="openDeleteVacancyModal(${v.id}, '${(v.position_title || '').replace(/'/g, "\\'")}', '${(v.partner_name || '').replace(/'/g, "\\'")}', ${v.total_applicants || 0})" title="Hapus Lowongan"
            class="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-400 transition cursor-pointer">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (typeof renderPaginationBar === 'function') {
    renderPaginationBar({
      containerId: 'mitra-vacancies-pagination',
      totalItems: data.length,
      currentPage: mitraVacanciesPage,
      pageSize: mitraVacanciesPageSize,
      onPageChange: 'changeMitraVacanciesPage',
      onPageSizeChange: 'changeMitraVacanciesPageSize',
      itemLabel: 'permintaan mitra'
    });
  }
}

function changeMitraVacanciesPage(page) {
  mitraVacanciesPage = page;
  renderMitraVacanciesTable(currentMitraVacanciesList);
}

function changeMitraVacanciesPageSize(size) {
  mitraVacanciesPageSize = parseInt(size, 10) || 5;
  mitraVacanciesPage = 1;
  renderMitraVacanciesTable(currentMitraVacanciesList);
}

function openAddVacancyModal() {
  const form = document.getElementById('form-vacancy');
  if (form) form.reset();

  const idInput = document.getElementById('vac-id');
  if (idInput) idInput.value = '';

  const titleEl = document.getElementById('modal-vac-title');
  if (titleEl) titleEl.textContent = 'Tambah Permintaan Mitra Baru';

  const modal = document.getElementById('modal-vacancy');
  if (modal) modal.classList.remove('hidden');
}

function openEditVacancyModal(id) {
  const vac = (vacancies || []).find(v => v.id == id);
  if (!vac) {
    showToast('Data permintaan mitra tidak ditemukan.', true);
    return;
  }

  const idInput = document.getElementById('vac-id');
  if (idInput) idInput.value = vac.id;

  const posInput = document.getElementById('vac-position');
  if (posInput) posInput.value = vac.position_title || '';

  const partnerInput = document.getElementById('vac-partner');
  if (partnerInput) partnerInput.value = vac.partner_name || '';

  const cityInput = document.getElementById('vac-city');
  if (cityInput) cityInput.value = vac.target_city || 'Semarang';

  const quotaInput = document.getElementById('vac-quota');
  if (quotaInput) quotaInput.value = vac.quota || 10;

  const eduSelect = document.getElementById('vac-edu');
  if (eduSelect) eduSelect.value = vac.min_education || 'SMA/SMK';

  const ageInput = document.getElementById('vac-age');
  if (ageInput) ageInput.value = vac.max_age || 30;

  const statusSelect = document.getElementById('vac-status');
  if (statusSelect) statusSelect.value = vac.status || 'Dibuka';

  const titleEl = document.getElementById('modal-vac-title');
  if (titleEl) titleEl.textContent = `Edit Permintaan: ${vac.position_title}`;

  const modal = document.getElementById('modal-vacancy');
  if (modal) modal.classList.remove('hidden');
}

async function handleSaveVacancy(e) {
  e.preventDefault();

  const id = document.getElementById('vac-id')?.value;
  const position_title = document.getElementById('vac-position')?.value.trim();
  const partner_name = document.getElementById('vac-partner')?.value.trim();
  const target_city = document.getElementById('vac-city')?.value.trim() || 'Semarang';
  const quota = parseInt(document.getElementById('vac-quota')?.value, 10) || 10;
  const min_education = document.getElementById('vac-edu')?.value || 'SMA/SMK';
  const max_age = parseInt(document.getElementById('vac-age')?.value, 10) || 30;
  const status = document.getElementById('vac-status')?.value || 'Dibuka';

  if (!position_title || !partner_name) {
    showToast('Posisi jabatan dan nama mitra wajib diisi.', true);
    return;
  }

  const payload = {
    position_title,
    partner_name,
    target_city,
    quota,
    min_education,
    max_age,
    status
  };

  const btnSave = document.getElementById('btn-save-vac');
  if (btnSave) {
    btnSave.disabled = true;
    btnSave.innerHTML = `<span>Menyimpan...</span>`;
  }

  try {
    const isEdit = Boolean(id);
    const url = isEdit ? `/api/v1/vacancies/${id}` : '/api/v1/vacancies';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const json = await res.json();
    if (!json.success) {
      showToast(json.message || 'Gagal menyimpan data.', true);
      return;
    }

    showToast(isEdit ? 'Data permintaan mitra berhasil diperbarui.' : 'Permintaan mitra baru berhasil ditambahkan.');
    closeModal('modal-vacancy');

    await fetchVacancies();
    if (typeof fetchDashboardMetrics === 'function') fetchDashboardMetrics();
  } catch (err) {
    console.error('Error saving vacancy:', err);
    showToast('Terjadi kesalahan jaringan saat menyimpan data.', true);
  } finally {
    if (btnSave) {
      btnSave.disabled = false;
      btnSave.innerHTML = `<span>Simpan Data</span>`;
    }
  }
}

async function quickToggleVacancyStatus(id, currentStatus) {
  const newStatus = currentStatus === 'Dibuka' ? 'Ditutup' : 'Dibuka';

  try {
    const res = await fetch(`/api/v1/vacancies/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    const json = await res.json();
    if (json.success) {
      showToast(`Status lowongan diubah menjadi "${newStatus}".`);
      await fetchVacancies();
      if (typeof fetchDashboardMetrics === 'function') fetchDashboardMetrics();
    } else {
      showToast(json.message || 'Gagal mengubah status lowongan.', true);
    }
  } catch (err) {
    console.error('Toggle status error:', err);
    showToast('Terjadi kesalahan saat mengubah status lowongan.', true);
  }
}

function openDeleteVacancyModal(id, title, partner, totalApplicants) {
  pendingDeleteVacId = id;
  const descEl = document.getElementById('del-vac-desc');
  const titleEl = document.getElementById('del-vac-title');

  if (titleEl) titleEl.textContent = `Hapus "${title}"?`;
  if (descEl) {
    if (totalApplicants > 0) {
      descEl.innerHTML = `Perhatian: Lowongan pada <strong>${partner}</strong> ini memiliki <strong>${totalApplicants} kandidat</strong> terdaftar. Menghapus lowongan ini akan menghapus relasi kandidat terkait secara permanen. Apakah Anda yakin?`;
    } else {
      descEl.textContent = `Apakah Anda yakin ingin menghapus lowongan "${title}" (${partner}) secara permanen?`;
    }
  }

  const btnConfirm = document.getElementById('btn-confirm-delete-vac');
  if (btnConfirm) {
    btnConfirm.onclick = () => executeDeleteVacancy(totalApplicants > 0);
  }

  const modal = document.getElementById('modal-delete-vacancy');
  if (modal) modal.classList.remove('hidden');
}

async function executeDeleteVacancy(isForced) {
  if (!pendingDeleteVacId) return;

  const btnConfirm = document.getElementById('btn-confirm-delete-vac');
  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.textContent = 'Menghapus...';
  }

  try {
    const url = `/api/v1/vacancies/${pendingDeleteVacId}${isForced ? '?force=true' : ''}`;
    const res = await fetch(url, { method: 'DELETE' });
    const json = await res.json();

    if (json.success) {
      showToast('Permintaan mitra berhasil dihapus.');
      closeModal('modal-delete-vacancy');
      pendingDeleteVacId = null;
      await fetchVacancies();
      await fetchApplicants();
      if (typeof fetchDashboardMetrics === 'function') fetchDashboardMetrics();
    } else {
      showToast(json.message || 'Gagal menghapus lowongan mitra.', true);
    }
  } catch (err) {
    console.error('Delete vacancy error:', err);
    showToast('Terjadi kesalahan jaringan saat menghapus data.', true);
  } finally {
    if (btnConfirm) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = 'Hapus Permanen';
    }
  }
}

function downloadMitraExcel(vacancyId, positionTitle, partnerName) {
  showToast(`Mengunduh rekap Excel (.xlsx) kandidat lolos ${positionTitle} (${partnerName})...`);
  window.location.href = `/api/v1/recapitulation/export-excel?vacancy_id=${encodeURIComponent(vacancyId)}`;
}
