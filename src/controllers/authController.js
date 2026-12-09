const { User } = require('../models');
const { verifyPassword, signToken, JWT_EXPIRES_SECONDS } = require('../services/authService');

function buildAuthCookie(token, maxAgeSeconds) {
  return `kam_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

async function login(req, res) {
  try {
    const { username, password } = req.body || {};
    const cleanUser = typeof username === 'string' ? username.trim() : '';

    if (!cleanUser || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username dan password wajib diisi.'
      });
    }

    const user = await User.findByUsername(cleanUser);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda sedang dinonaktifkan. Hubungi Administrator HRD.'
      });
    }

    await User.updateLastLogin(user.id);
    const freshUser = await User.findById(user.id);
    const token = signToken(freshUser);

    res.setHeader('Set-Cookie', buildAuthCookie(token, JWT_EXPIRES_SECONDS));
    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      token,
      user: freshUser
    });
  } catch (err) {
    console.error('[AUTH LOGIN ERROR]', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memproses login.',
      error: err.message
    });
  }
}

async function me(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user
  });
}

async function logout(req, res) {
  res.setHeader('Set-Cookie', buildAuthCookie('', 0));
  return res.status(200).json({
    success: true,
    message: 'Logout berhasil.'
  });
}

module.exports = {
  login,
  me,
  logout
};
