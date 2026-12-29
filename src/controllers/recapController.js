const { Candidate, Vacancy } = require('../models');
const ExcelJS = require('exceljs');

async function getStage1Recap(req, res) {
  try {
    const rows = await Candidate.getStage1Recap();

    return res.status(200).json({
      success: true,
      count: rows.length,
      stage: 'Tahap I (Lolos Sortir Administrasi)',
      data: rows
    });
  } catch (err) {
    console.error('[STAGE 1 RECAP ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekapitulasi Tahap I.', error: err.message });
  }
}

async function getStage2Recap(req, res) {
  try {
    const rows = await Candidate.getStage2Recap();

    return res.status(200).json({
      success: true,
      count: rows.length,
      stage: 'Tahap II (Lolos Seleksi HRD)',
      data: rows
    });
  } catch (err) {
    console.error('[STAGE 2 RECAP ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil rekapitulasi Tahap II.', error: err.message });
  }
}

async function exportRecapExcel(req, res) {
  try {
    const vacancyId = req.query.vacancy_id ? parseInt(req.query.vacancy_id, 10) : null;

    if (vacancyId) {
      const vacancy = await Vacancy.findById(vacancyId);
      if (!vacancy) {
        return res.status(404).json({ success: false, message: 'Lowongan mitra tidak ditemukan.' });
      }

      const passedRows = await Candidate.getPassedHrdByVacancy(vacancyId);
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'PT Kinarya Alihdaya Mandiri';
      workbook.created = new Date();

      const sheet = workbook.addWorksheet('Kandidat Lolos HRD');
      sheet.columns = [
        { header: 'No', key: 'no', width: 6 },
        { header: 'Nama Lengkap', key: 'nama', width: 28 },
        { header: 'Nomor WhatsApp', key: 'phone', width: 18 },
        { header: 'Email', key: 'email', width: 26 },
        { header: 'Posisi', key: 'posisi', width: 24 },
        { header: 'Perusahaan Mitra', key: 'mitra', width: 24 },
        { header: 'Pendidikan', key: 'pendidikan', width: 14 },
        { header: 'Institusi Kampus / Sekolah', key: 'kampus', width: 28 },
        { header: 'Usia', key: 'usia', width: 8 },
        { header: 'Domisili', key: 'domisili', width: 16 },
        { header: 'Pengalaman', key: 'pengalaman', width: 20 },
        { header: 'Keputusan HRD', key: 'status_hrd', width: 20 },
        { header: 'Catatan Evaluator Wawancara', key: 'notes', width: 35 }
      ];

      passedRows.forEach((c, idx) => {
        sheet.addRow({
          no: idx + 1,
          nama: c.full_name,
          phone: c.phone,
          email: c.email || '-',
          posisi: c.position_title,
          mitra: c.partner_name,
          pendidikan: c.education_degree || '-',
          kampus: c.campus_name || '-',
          usia: c.age || '-',
          domisili: c.domicile_city || '-',
          pengalaman: c.total_experience_label || 'Fresh Graduate',
          status_hrd: c.status_hrd,
          notes: c.notes || '-'
        });
      });

      sheet.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F3D78' }
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });

      const partnerSlug = (vacancy.partner_name || 'Mitra').replace(/[^a-zA-Z0-9_-]/g, '_');
      const posSlug = (vacancy.position_title || 'Posisi').replace(/[^a-zA-Z0-9_-]/g, '_');
      const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
      const fileName = `Rekap_Lolos_${partnerSlug}_${posSlug}_${dateStr}.xlsx`;

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

      await workbook.xlsx.write(res);
      return res.end();
    }

    const tahap1Rows = await Candidate.getStage1Recap();
    const tahap2Rows = await Candidate.getStage2Recap();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'PT Kinarya Alihdaya Mandiri';
    workbook.created = new Date();

    const sheet1 = workbook.addWorksheet('Rekap Tahap I (Sortir)');
    sheet1.columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'Nama Lengkap', key: 'nama', width: 28 },
      { header: 'Nomor WhatsApp', key: 'phone', width: 18 },
      { header: 'Email', key: 'email', width: 26 },
      { header: 'Posisi Dilamar', key: 'posisi', width: 25 },
      { header: 'Mitra Rekanan', key: 'mitra', width: 25 },
      { header: 'Pendidikan', key: 'pendidikan', width: 14 },
      { header: 'Institusi Kampus / Sekolah', key: 'kampus', width: 28 },
      { header: 'Usia', key: 'usia', width: 8 },
      { header: 'Domisili', key: 'domisili', width: 16 },
      { header: 'Status Sortir', key: 'status_sortir', width: 16 },
      { header: 'Respon Jadwal', key: 'status_interview', width: 18 }
    ];

    tahap1Rows.forEach((c, idx) => {
      sheet1.addRow({
        no: idx + 1,
        nama: c.full_name,
        phone: c.phone,
        email: c.email,
        posisi: c.position_title,
        mitra: c.partner_name,
        pendidikan: c.education_degree,
        kampus: c.campus_name,
        usia: c.age,
        domisili: c.domicile_city,
        status_sortir: c.status_sortir,
        status_interview: c.status_interview
      });
    });

    const sheet2 = workbook.addWorksheet('Rekap Tahap II (HRD)');
    sheet2.columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'Nama Lengkap', key: 'nama', width: 28 },
      { header: 'Nomor WhatsApp', key: 'phone', width: 18 },
      { header: 'Posisi Outsourcing', key: 'posisi', width: 25 },
      { header: 'Mitra Rekanan', key: 'mitra', width: 25 },
      { header: 'Keputusan HRD', key: 'status_hrd', width: 22 },
      { header: 'Catatan Evaluasi Wawancara', key: 'notes', width: 35 }
    ];

    tahap2Rows.forEach((c, idx) => {
      sheet2.addRow({
        no: idx + 1,
        nama: c.full_name,
        phone: c.phone,
        posisi: c.position_title,
        mitra: c.partner_name,
        status_hrd: c.status_hrd,
        notes: c.notes || '-'
      });
    });

    [sheet1, sheet2].forEach(sheet => {
      sheet.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F3D78' } // Warna Korporat Biru Navy PT KAM
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Rekapitulasi_Seleksi_PT_KAM_2026.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('[EXPORT EXCEL ERROR]', err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Gagal mengekspor file Excel rekapitulasi.', error: err.message });
    }
  }
}

module.exports = {
  getStage1Recap,
  getStage2Recap,
  exportRecapExcel,
  exportExcel: exportRecapExcel
};
