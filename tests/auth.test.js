const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../src/services/authService');

describe('Authentication, User Management, and RBAC', () => {
  let hrdToken = '';
  let pimpinanToken = '';
  let tempUserId = null;

  afterAll(async () => {
    if (tempUserId) {
      await pool.query('DELETE FROM users WHERE id = ?', [tempUserId]);
    }
    await pool.end();
  });

  it('harus melakukan hashing scrypt dan verifikasi JWT dengan benar', () => {
    const hash = hashPassword('Rahasia#2026');
    expect(verifyPassword('Rahasia#2026', hash)).toBe(true);
    expect(verifyPassword('SalahPassword', hash)).toBe(false);

    const token = signToken({
      id: 99,
      username: 'tester',
      full_name: 'Tester Unit',
      role: 'Staf HRD',
      position_title: 'Tester'
    });
    const decoded = verifyToken(token);
    expect(decoded).toBeTruthy();
    expect(decoded.sub).toBe(99);
    expect(decoded.role).toBe('Staf HRD');
  });

  it('harus menolak akses endpoint terproteksi tanpa token (401)', async () => {
    const resDash = await request(app).get('/api/v1/dashboard/metrics');
    const resApps = await request(app).get('/api/v1/applicants');
    const resUsers = await request(app).get('/api/v1/users');
    expect(resDash.statusCode).toBe(401);
    expect(resApps.statusCode).toBe(401);
    expect(resUsers.statusCode).toBe(401);
  });

  it('harus menolak login dengan password salah (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'hrd_kam', password: 'WrongPassword123' });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('harus berhasil login sebagai Staf HRD dan Pimpinan PT KAM', async () => {
    const hrdRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'hrd_kam', password: 'KamHrd#2026' });
    expect(hrdRes.statusCode).toBe(200);
    expect(hrdRes.body.success).toBe(true);
    expect(hrdRes.body.user.role).toBe('Staf HRD');
    expect(hrdRes.body.token).toBeTruthy();
    hrdToken = hrdRes.body.token;

    const pimpRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'pimpinan_kam', password: 'KamPimpinan#2026' });
    expect(pimpRes.statusCode).toBe(200);
    expect(pimpRes.body.user.role).toBe('Pimpinan');
    pimpinanToken = pimpRes.body.token;
  });

  it('harus membatasi Pimpinan dari fitur operasional HRD dan membatasi Staf HRD dari manajemen user (403)', async () => {
    const dashRes = await request(app)
      .get('/api/v1/dashboard/metrics')
      .set('Authorization', `Bearer ${pimpinanToken}`);
    expect(dashRes.statusCode).toBe(200);

    const appRes = await request(app)
      .get('/api/v1/applicants')
      .set('Authorization', `Bearer ${pimpinanToken}`);
    expect(appRes.statusCode).toBe(403);

    const pimpUsersRes = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${pimpinanToken}`);
    expect(pimpUsersRes.statusCode).toBe(200);

    const hrdUsersRes = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${hrdToken}`);
    expect(hrdUsersRes.statusCode).toBe(403);
  });

  it('harus mengizinkan Pimpinan mengelola CRUD pengguna dan login akun baru', async () => {
    const uname = `test_user_${Date.now()}`;
    const createRes = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${pimpinanToken}`)
      .send({
        username: uname,
        password: 'PasswordUji#1',
        full_name: 'Staf HRD Penguji',
        role: 'Staf HRD',
        position_title: 'Staff Rekrutmen'
      });
    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.username).toBe(uname);
    tempUserId = createRes.body.data.id;

    const listRes = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${pimpinanToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.some(u => u.id === tempUserId)).toBe(true);

    const loginNew = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: uname, password: 'PasswordUji#1' });
    expect(loginNew.statusCode).toBe(200);

    const delRes = await request(app)
      .delete(`/api/v1/users/${tempUserId}`)
      .set('Authorization', `Bearer ${pimpinanToken}`);
    expect(delRes.statusCode).toBe(200);
    tempUserId = null;
  });
});
