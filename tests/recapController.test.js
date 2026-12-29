const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('Two-Stage Recapitulation Module (Single Master DB)', () => {
  let token = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'pimpinan_kam', password: 'KamPimpinan#2026' });
    token = loginRes.body.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  it('harus memfilter kandidat Tahap I berdasarkan status_sortir = Lolos Sortir', async () => {
    const res = await request(app)
      .get('/api/v1/recapitulation/stage1')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(Array.isArray(res.body.data)).toBeTruthy();
    res.body.data.forEach(c => {
      expect(c.status_sortir).toEqual('Lolos Sortir');
    });
  });

  it('harus memfilter kandidat Tahap II berdasarkan status_hrd = Lolos Seleksi HRD', async () => {
    const res = await request(app)
      .get('/api/v1/recapitulation/stage2')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(Array.isArray(res.body.data)).toBeTruthy();
    res.body.data.forEach(c => {
      expect(c.status_hrd).toEqual('Lolos Seleksi HRD');
    });
  });

  it('harus mampu mengunduh berkas rekapitulasi lengkap dalam format Excel (.xlsx)', async () => {
    const res = await request(app)
      .get('/api/v1/recapitulation/export-excel')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(res.headers['content-disposition']).toContain('.xlsx');
  });

  it('harus mampu mengunduh rekap Excel (.xlsx) kandidat Lolos Seleksi HRD per mitra/posisi', async () => {
    const [vac] = await pool.query('SELECT id, partner_name, position_title FROM job_vacancies ORDER BY id ASC LIMIT 1');
    const vacId = vac.length > 0 ? vac[0].id : 8;
    const res = await request(app)
      .get(`/api/v1/recapitulation/export-excel?vacancy_id=${vacId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(res.headers['content-disposition']).toContain('Rekap_Lolos_');
    expect(res.headers['content-disposition']).toContain('.xlsx');
  });

  it('harus menolak ekspor Excel per mitra jika vacancy_id tidak ditemukan (404)', async () => {
    const res = await request(app)
      .get('/api/v1/recapitulation/export-excel?vacancy_id=999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(404);
    expect(res.body.success).toBe(false);
  });
});

