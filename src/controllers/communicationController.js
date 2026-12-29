const { Candidate } = require('../models');
const { generateWaUrl } = require('../services/waService');

async function getCandidateWaLink(req, res) {
  try {
    const { id } = req.params;
    const { schedule } = req.query;

    const candidate = await Candidate.findById(id);

    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan.' });
    }

    const waUrl = generateWaUrl(candidate, schedule);

    return res.status(200).json({
      success: true,
      candidateId: candidate.id,
      phone: candidate.phone,
      waUrl: waUrl
    });
  } catch (err) {
    console.error('[WA LINK ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal membuat tautan WhatsApp.', error: err.message });
  }
}

async function updateInterviewStatus(req, res) {
  try {
    const { id } = req.params;
    const { statusInterview, interviewSchedule } = req.body;

    const allowed = ['Belum Dihubungi', 'Bersedia', 'Menolak', 'Tidak Merespons', 'Tidak Diproses'];
    if (statusInterview && !allowed.includes(statusInterview)) {
      return res.status(400).json({ success: false, message: `Status interview tidak valid. Pilih dari: ${allowed.join(', ')}` });
    }

    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan.' });
    }

    const updated = await Candidate.updateInterviewStatus(id, {
      statusInterview,
      interviewSchedule
    });

    return res.status(200).json({
      success: true,
      message: `Status respon wawancara berhasil diperbarui menjadi '${statusInterview || candidate.status_interview}'.`,
      data: updated
    });
  } catch (err) {
    console.error('[UPDATE INT STATUS ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status interview kandidat.', error: err.message });
  }
}

async function bulkUpdateInterviewSchedule(req, res) {
  try {
    const { candidateIds, interviewSchedule, statusInterview, schedules } = req.body;

    const hasSlotSchedules = Array.isArray(schedules) && schedules.length > 0;
    if (!hasSlotSchedules && !interviewSchedule) {
      return res.status(400).json({ success: false, message: 'Jadwal wawancara wajib diisi.' });
    }

    const affected = await Candidate.bulkUpdateInterviewSchedule({
      candidateIds,
      interviewSchedule,
      statusInterview,
      schedules
    });

    return res.status(200).json({
      success: true,
      message: `Jadwal wawancara berhasil diperbarui serentak untuk ${affected} kandidat.`,
      affectedRows: affected
    });
  } catch (err) {
    console.error('[BULK UPDATE SCHEDULE ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui jadwal wawancara secara serentak.', error: err.message });
  }
}

module.exports = {
  getCandidateWaLink,
  updateInterviewStatus,
  bulkUpdateInterviewSchedule
};
