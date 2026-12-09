const express = require('express');
const router = express.Router();
const { login, me, logout } = require('../controllers/authController');
const { requireAuth } = require('../middlewares/auth');

router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);

module.exports = router;
