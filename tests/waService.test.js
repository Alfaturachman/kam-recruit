const { generateWaUrl } = require('../src/services/waService');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('WhatsApp Communication Module (Non-Emoji Compliance - ADR-004)', () => {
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

  it('harus menghasilkan URL WhatsApp resmi tanpa mengandung karakter emoji apa pun', () => {
    const candidate = {
      phone: '+62895402875844',
      fullName: 'Imam Kuswoyo',
      position: 'Customer Service Rep',
      partner: 'PT Telkom Akses'
    };
    const schedule = 'Kamis, 5 November 2026 pukul 09.00 WIB';
    const url = generateWaUrl(candidate, schedule);

    expect(url).toContain('https://wa.me/62895402875844');
    expect(url).toContain('PT%20Kinarya%20Alihdaya%20Mandiri');

    // Validasi ketat bahwa tidak ada karakter emoji (Extended_Pictographic)
    const decoded = decodeURIComponent(url);
    const emojiRegex = /\p{Extended_Pictographic}/u;
    expect(emojiRegex.test(decoded)).toBeFalsy();
  });

  it('harus memperbarui status respon interview kandidat via API PUT /api/v1/candidates/:id/interview-status', async () => {
    // Dapatkan ID kandidat pertama
    const [cand] = await pool.query('SELECT id FROM candidates LIMIT 1');
    const candId = cand[0].id;

    const res = await request(app)
      .put(`/api/v1/candidates/${candId}/interview-status`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        statusInterview: 'Bersedia',
        interviewSchedule: 'Kamis, 5 Nov (09.00 WIB)'
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.body.data.status_interview).toEqual('Bersedia');
  });

  it('harus memperbarui jadwal interview secara serentak (bulk) via API PUT /api/v1/candidates/bulk/interview-schedule', async () => {
    const res = await request(app)
      .put('/api/v1/candidates/bulk/interview-schedule')
      .set('Authorization', `Bearer ${token}`)
      .send({
        interviewSchedule: 'Senin, 10 November 2026 pukul 10.00 WIB',
        statusInterview: 'Bersedia'
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.body.affectedRows).toBeGreaterThanOrEqual(0);
  });

  it('harus mendukung pembagian slot jam per kandidat (schedules[]) pada bulk interview schedule', async () => {
    const [lolosRows] = await pool.query("SELECT id, status_interview, interview_schedule FROM candidates WHERE status_sortir = 'Lolos Sortir' LIMIT 2");
    const schedules = lolosRows.map((row, idx) => ({
      id: row.id,
      interviewSchedule: `Rabu, 9 Desember 2026 pukul ${idx === 0 ? '09.00' : '09.30'} WIB`
    }));

    const res = await request(app)
      .put('/api/v1/candidates/bulk/interview-schedule')
      .set('Authorization', `Bearer ${token}`)
      .send({
        schedules: schedules.length > 0 ? schedules : [{ id: 999999, interviewSchedule: 'Rabu, 9 Desember 2026 pukul 09.00 WIB' }]
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();

    for (const row of lolosRows) {
      await pool.query('UPDATE candidates SET status_interview = ?, interview_schedule = ? WHERE id = ?', [
        row.status_interview,
        row.interview_schedule,
        row.id
      ]);
    }
  });
});

