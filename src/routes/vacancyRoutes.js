const express = require('express');
const router = express.Router();
const {
  getAllVacancies,
  getVacancyById,
  createVacancy,
  updateVacancy,
  updateVacancyStatus,
  deleteVacancy
} = require('../controllers/vacancyController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth);

router.get('/', getAllVacancies);
router.get('/:id', getVacancyById);
router.post('/', requireRole('Staf HRD'), createVacancy);
router.put('/:id', requireRole('Staf HRD'), updateVacancy);
router.patch('/:id/status', requireRole('Staf HRD'), updateVacancyStatus);
router.delete('/:id', requireRole('Staf HRD'), deleteVacancy);

module.exports = router;

