const { verifyToken } = require('../services/authService');
const User = require('../models/User');

function parseCookie(cookieHeader, key) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === key) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return parseCookie(req.headers.cookie, 'kam_token');
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Autentikasi diperlukan. Silakan login terlebih dahulu.'
    });
  }

  const decoded = verifyToken(token);
  if (!decoded || !decoded.sub) {
    return res.status(401).json({
      success: false,
      message: 'Sesi login tidak valid atau telah kedaluwarsa. Silakan login kembali.'
    });
  }

  try {
    const user = await User.findById(decoded.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Akun pengguna tidak ditemukan atau sedang dinonaktifkan.'
      });
    }
    req.user = user;
    return next();
  } catch (err) {
    console.error('[AUTH MIDDLEWARE ERROR]', err);
    return res.status(500).json({
      success: false,
      message: 'Gagal memverifikasi sesi pengguna.'
    });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Autentikasi diperlukan.'
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Fitur ini hanya dapat diakses oleh ${allowedRoles.join(' atau ')}.`
      });
    }
    return next();
  };
}

module.exports = {
  extractToken,
  requireAuth,
  requireRole
};
