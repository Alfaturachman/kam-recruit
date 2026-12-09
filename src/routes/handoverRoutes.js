const express = require('express');
const router = express.Router();
const { downloadBundleZip, submitToPartner } = require('../controllers/handoverController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth, requireRole('Staf HRD'));

router.get('/bundle-zip', downloadBundleZip);
router.post('/submit-to-partner', submitToPartner);

module.exports = router;

