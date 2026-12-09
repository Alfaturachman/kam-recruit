const express = require('express');
const router = express.Router();
const { getCandidateWaLink, updateInterviewStatus, bulkUpdateInterviewSchedule } = require('../controllers/communicationController');
const { submitHrdAssessment } = require('../controllers/interviewController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth, requireRole('Staf HRD'));

router.put('/bulk/interview-schedule', bulkUpdateInterviewSchedule);
router.get('/:id/wa-link', getCandidateWaLink);
router.put('/:id/interview-status', updateInterviewStatus);
router.put('/:id/hrd-assessment', submitHrdAssessment);

module.exports = router;
