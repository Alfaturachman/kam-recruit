const { User } = require('../models');

const VALID_ROLES = ['Staf HRD', 'Pimpinan'];

async function listUsers(req, res) {
  try {
    const users = await User.findAll();
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (err) {
    console.error('[LIST USERS ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pengguna.', error: err.message });
  }
}

async function createUser(req, res) {
  try {
    const { username, password, full_name, email, role, position_title } = req.body || {};
    const cleanUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';

    if (!cleanUsername || !cleanName || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, nama lengkap, dan password wajib diisi.'
      });
    }

    if (!/^[a-z0-9._-]{3,50}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung (3–50 karakter).'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal harus terdiri dari 6 karakter.'
      });
    }

    const userRole = role || 'Staf HRD';
    if (!VALID_ROLES.includes(userRole)) {
      return res.status(400).json({
        success: false,
        message: `Peran pengguna harus salah satu dari: ${VALID_ROLES.join(', ')}.`
      });
    }

    const existing = await User.findByUsername(cleanUsername);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Username '${cleanUsername}' sudah terdaftar.`
      });
    }

    const created = await User.create({
      username: cleanUsername,
      password,
      full_name: cleanName,
      email: email ? email.trim() : null,
      role: userRole,
      position_title: position_title ? position_title.trim() : (userRole === 'Pimpinan' ? 'Pimpinan PT KAM' : 'HRD Recruitment')
    });

    return res.status(201).json({
      success: true,
      message: `Pengguna '${created.full_name}' berhasil ditambahkan.`,
      data: created
    });
  } catch (err) {
    console.error('[CREATE USER ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan pengguna baru.', error: err.message });
  }
}

async function updateUser(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await User.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const { full_name, email, role, position_title, is_active, password } = req.body || {};

    if (role !== undefined && !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Peran pengguna harus salah satu dari: ${VALID_ROLES.join(', ')}.`
      });
    }

    if (password !== undefined && password !== '' && password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal harus terdiri dari 6 karakter.'
      });
    }

    if (req.user && req.user.id === id) {
      if (is_active === false || is_active === 0) {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat menonaktifkan akun Anda sendiri saat sedang login.'
        });
      }
      if (role !== undefined && role !== req.user.role) {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat mengubah peran akun Anda sendiri.'
        });
      }
    }

    const updated = await User.update(id, {
      full_name: full_name !== undefined ? full_name.trim() : undefined,
      email,
      role,
      position_title: position_title !== undefined ? position_title.trim() : undefined,
      is_active,
      password: password || undefined
    });

    return res.status(200).json({
      success: true,
      message: `Data pengguna '${updated.full_name}' berhasil diperbarui.`,
      data: updated
    });
  } catch (err) {
    console.error('[UPDATE USER ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui pengguna.', error: err.message });
  }
}

async function deleteUser(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (req.user && req.user.id === id) {
      return res.status(400).json({
        success: false,
        message: 'Anda tidak dapat menghapus akun Anda sendiri yang sedang digunakan.'
      });
    }

    const existing = await User.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    await User.deleteById(id);
    return res.status(200).json({
      success: true,
      message: `Pengguna '${existing.full_name}' berhasil dihapus.`
    });
  } catch (err) {
    console.error('[DELETE USER ERROR]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus pengguna.', error: err.message });
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser
};
