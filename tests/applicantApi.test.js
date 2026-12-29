const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('Applicant API Endpoints (Consolidating 8 Separate Glints CSVs)', () => {
  let token = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'hrd_kam', password: 'KamHrd#2026' });
    token = loginRes.body.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  const perPosisiDir = path.resolve(__dirname, '../sample_data/glints_per_posisi');

  it('harus berhasil menyatukan 8 berkas CSV Glints yang terpisah menjadi 80 kandidat terpusat dalam 1 impor', async () => {
    const csvFiles = fs.readdirSync(perPosisiDir).filter(f => f.endsWith('.csv')).sort();
    expect(csvFiles.length).toEqual(8);

    let req = request(app)
      .post('/api/v1/applicants/import')
      .set('Authorization', `Bearer ${token}`)
      .field('vacancy_id', 'AUTO');

    for (const file of csvFiles) {
      req = req.attach('files', path.join(perPosisiDir, file));
    }

    const res = await req;
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.body.totalFiles).toEqual(8);
    expect(res.body.count).toEqual(80);
    expect(res.body.positions.length).toEqual(8);
  });

  it('harus mengembalikan gabungan 80 pelamar lintas 8 posisi pada GET /api/v1/applicants untuk disortir HRD di 1 tempat', async () => {
    const res = await request(app)
      .get('/api/v1/applicants')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.body.data.length).toBeGreaterThanOrEqual(80);

    const positions = new Set(res.body.data.map(c => c.position_title));
    [
      'Administrasi Support',
      'Technical Support',
      'Sales Marketing',
      'Team Leader Sales',
      'Customer Engineer',
      'Operator Mekanik',
      'Security Pria',
      'Security Wanita'
    ].forEach(pos => expect(positions.has(pos)).toBe(true));

    const rani = res.body.data.find(c => c.email === 'rani.puspitasari01@gmail.com');
    expect(rani).toBeDefined();
    expect(rani.position_title).toEqual('Administrasi Support');
    expect(rani.status_sortir).toEqual('Belum Disortir');

    const kartika = res.body.data.find(c => c.email === 'kartika.widyawati80@gmail.com');
    expect(kartika).toBeDefined();
    expect(kartika.position_title).toEqual('Security Wanita');
    expect(kartika.status_sortir).toEqual('Belum Disortir');
  });

  it('harus mengambil detail pelamar tertentu dengan ID', async () => {
    const listRes = await request(app)
      .get('/api/v1/applicants')
      .set('Authorization', `Bearer ${token}`);
    const firstCand = listRes.body.data[0];

    const res = await request(app)
      .get(`/api/v1/applicants/${firstCand.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.body.data.id).toEqual(firstCand.id);
    expect(Array.isArray(res.body.data.experiences)).toBeTruthy();
  });

  it('harus berhasil meloloskan dan membatalkan lolos sortir pelamar', async () => {
    const listRes = await request(app)
      .get('/api/v1/applicants')
      .set('Authorization', `Bearer ${token}`);
    const cand = listRes.body.data[0];

    // Loloskan
    const approveRes = await request(app)
      .post('/api/v1/applicants/bulk-sortir')
      .set('Authorization', `Bearer ${token}`)
      .send({ candidate_ids: [cand.id], status_sortir: 'Lolos Sortir' });
    expect(approveRes.statusCode).toEqual(200);
    expect(approveRes.body.success).toBe(true);

    const checkApprove = await request(app)
      .get(`/api/v1/applicants/${cand.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(checkApprove.body.data.status_sortir).toEqual('Lolos Sortir');
    expect(checkApprove.body.data.status_interview).toEqual('Belum Dihubungi');

    // Batalkan lolos sortir ke Belum Disortir
    const cancelRes = await request(app)
      .post('/api/v1/applicants/bulk-sortir')
      .set('Authorization', `Bearer ${token}`)
      .send({ candidate_ids: [cand.id], status_sortir: 'Belum Disortir' });
    expect(cancelRes.statusCode).toEqual(200);
    expect(cancelRes.body.success).toBe(true);

    const checkCancel = await request(app)
      .get(`/api/v1/applicants/${cand.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(checkCancel.body.data.status_sortir).toEqual('Belum Disortir');
    expect(checkCancel.body.data.status_interview).toEqual('Belum Dihubungi');
  });

  it('harus menolak unggahan berkas CSV dengan header tidak sesuai format Glints dengan HTTP 400 (BB-09)', async () => {
    const res = await request(app)
      .post('/api/v1/applicants/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('Kolom_A,Kolom_B\nNilai1,Nilai2\n', 'utf-8'), 'berkas_salah.csv');
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/kolom wajib Glints/i);
  });

  it('harus menolak unggahan berkas CSV dengan nama kosong atau nomor telepon kurang digit dengan HTTP 400', async () => {
    const invalidCsv = [
      'Job Title,Application Date,First Name,Last Name,Email,Phone',
      'Administrasi Support,2026-11-18,,,pelamar.salah@gmail.com,08123'
    ].join('\n');
    const res = await request(app)
      .post('/api/v1/applicants/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from(invalidCsv, 'utf-8'), 'data_invalid.csv');
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/nama pelamar wajib diisi.*nomor telepon/i);
  });
});
