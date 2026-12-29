const pool = require('../config/database');
const { Candidate, Vacancy } = require('../models');
const { parseGlintsExcel } = require('../services/glintsParser');

// Import single or multi-file Glints exports with default status 'Belum Disortir'
// so HRD reviews every applicant without silent auto-exclusions.
async function importGlints(req, res) {
  const uploadedFiles = [];
  if (req.file) uploadedFiles.push(req.file);
  if (req.files && Array.isArray(req.files.file)) uploadedFiles.push(...req.files.file);
  if (req.files && Array.isArray(req.files.files)) uploadedFiles.push(...req.files.files);

  if (uploadedFiles.length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada berkas Glints yang diunggah.' });
  }

  const rawVacancyParam = req.body.vacancy_id;
  const isAutoMatch = !rawVacancyParam || String(rawVacancyParam).toUpperCase() === 'AUTO';
  const requestedVacancyId = !isAutoMatch ? parseInt(rawVacancyParam, 10) : null;

  try {
    const allVacancies = await Vacancy.findAllWithMetrics();
    const vacancyByTitle = new Map();
    for (const v of allVacancies) {
      if (v.position_title) {
        vacancyByTitle.set(String(v.position_title).trim().toLowerCase(), v);
      }
    }

    const explicitVacancy = requestedVacancyId
      ? (allVacancies.find(v => Number(v.id) === requestedVacancyId) || await Vacancy.findById(requestedVacancyId))
      : null;

    const defaultVacancy = explicitVacancy || allVacancies[0] || {
      id: 1,
      position_title: 'Umum',
      max_age: 30,
      min_education: 'SMA/SMK',
      target_city: 'Semarang'
    };

    const candidates = [];
    for (const uploaded of uploadedFiles) {
      const parsed = await parseGlintsExcel(uploaded.path);
      if (parsed && parsed.length > 0) {
        candidates.push(...parsed);
      }
    }

    if (candidates.length === 0) {
      return res.status(400).json({ success: false, message: 'Berkas Glints tidak memuat baris data pelamar yang valid.' });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      let importedCount = 0;
      const mergedPositions = new Set();

      for (const c of candidates) {
        let resolvedVacancy = defaultVacancy;
        if (isAutoMatch && c.appliedPosition) {
          const matched = vacancyByTitle.get(String(c.appliedPosition).trim().toLowerCase());
          if (matched) resolvedVacancy = matched;
        }

        const evalResult = {
          statusSortir: 'Belum Disortir',
          catatan: 'Menunggu peninjauan dan sortir HRD.'
        };

        if (resolvedVacancy.position_title) {
          mergedPositions.add(resolvedVacancy.position_title);
        }

        let parsedCreatedAt = null;
        if (c.appliedAt) {
          const d = new Date(c.appliedAt);
          if (!isNaN(d.getTime())) {
            parsedCreatedAt = d;
          } else {
            const parts = String(c.appliedAt).split(/[\/\-]/);
            if (parts.length === 3 && parts[2].length === 4) {
              const d2 = new Date(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
              if (!isNaN(d2.getTime())) parsedCreatedAt = d2;
            }
          }
        }

        await Candidate.upsertFromGlints(conn, {
          targetVacancyId: resolvedVacancy.id,
          applicant: c,
          evalResult,
          parsedCreatedAt
        });

        importedCount++;
      }

      await conn.commit();
      return res.status(200).json({
        success: true,
        message: `Berhasil menyatukan ${importedCount} pelamar dari ${uploadedFiles.length} berkas Glints ke master data (status: Belum Disortir untuk ditinjau HRD).`,
        count: importedCount,
        totalFiles: uploadedFiles.length,
        positions: [...mergedPositions]
      });
    } catch (dbErr) {
      await conn.rollback();
      throw dbErr;
    } finally {
      conn.release();
    }
  } catch (err) {
    if (err && err.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('[IMPORT ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses berkas impor Glints.', error: err.message });
  }
}

async function getApplicants(req, res) {
  try {
    const { vacancy_id, status_sortir, status_hrd, search } = req.query;

    const rows = await Candidate.findAll({
      vacancy_id,
      status_sortir,
      status_hrd,
      search
    });

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (err) {
    console.error('[GET APPLICANTS ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data pelamar.', error: err.message });
  }
}

async function getApplicantDetail(req, res) {
  try {
    const { id } = req.params;
    const candidate = await Candidate.findWithRelations(id);

    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan.' });
    }

    return res.status(200).json({
      success: true,
      data: candidate
    });
  } catch (err) {
    console.error('[GET DETAIL ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rincian kandidat.', error: err.message });
  }
}

async function bulkUpdateSortir(req, res) {
  try {
    const { candidate_ids, status_sortir } = req.body;
    if (!candidate_ids || !Array.isArray(candidate_ids) || candidate_ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Harap pilih minimal satu kandidat.' });
    }

    const newStatus = status_sortir || 'Lolos Sortir';
    await Candidate.bulkUpdateSortir(candidate_ids, newStatus);

    return res.status(200).json({
      success: true,
      message: `${candidate_ids.length} kandidat berhasil diperbarui status sortirnya menjadi '${newStatus}'.`
    });
  } catch (err) {
    console.error('[BULK UPDATE SORTIR ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status sortir massal.', error: err.message });
  }
}

module.exports = {
  importGlints,
  getApplicants,
  getApplicantDetail,
  bulkUpdateSortir
};
