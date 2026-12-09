const express = require('express');
const router = express.Router();
const { uploadExcel } = require('../middlewares/upload');
const { importGlints, getApplicants, getApplicantDetail, bulkUpdateSortir } = require('../controllers/applicantController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth, requireRole('Staf HRD'));

router.post('/import', uploadExcel.fields([{ name: 'files', maxCount: 20 }, { name: 'file', maxCount: 1 }]), importGlints);
router.post('/bulk-sortir', bulkUpdateSortir);
router.get('/', getApplicants);
router.get('/:id', getApplicantDetail);

module.exports = router;
