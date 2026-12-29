require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');
const { hashPassword } = require('../services/authService');

async function runMigrationAndSeed() {
  console.log('[MIGRATION] Running schema.sql...');
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

  const queries = schemaSql
    .split(';')
    .map(q => q.trim())
    .filter(q => q.length > 0);

  const conn = await pool.getConnection();
  try {
    for (const q of queries) {
      await conn.query(q);
    }
    console.log('[MIGRATION] All tables created successfully!');

    console.log('[SEED] Ensuring multi-position partner job vacancies...');
    const vacancies = [
      ['Administrasi Support', 'PT Telkom Akses', 'Semarang', 28, 'D3', 10, 'Dibuka'],
      ['Technical Support', 'PT Indonusa Telemedia', 'Semarang', 30, 'D3', 10, 'Dibuka'],
      ['Sales Marketing', 'PT Erajaya Swasembada', 'Semarang', 30, 'SMA/SMK', 15, 'Dibuka'],
      ['Team Leader Sales', 'PT Erajaya Swasembada', 'Semarang', 35, 'D3', 5, 'Dibuka'],
      ['Customer Engineer', 'PT Infomedia Nusantara', 'Semarang', 30, 'S1', 10, 'Dibuka'],
      ['Operator Mekanik', 'PT Logistik Prima', 'Semarang', 32, 'SMA/SMK', 12, 'Dibuka'],
      ['Security Pria', 'PT Kinarya Usaha Mandiri', 'Semarang', 35, 'SMA/SMK', 15, 'Dibuka'],
      ['Security Wanita', 'PT Kinarya Usaha Mandiri', 'Semarang', 32, 'SMA/SMK', 10, 'Dibuka']
    ];

    let insertedCount = 0;
    for (const v of vacancies) {
      const [found] = await conn.query(
        'SELECT id FROM job_vacancies WHERE position_title = ? LIMIT 1',
        [v[0]]
      );
      if (found.length === 0) {
        await conn.query(
          `INSERT INTO job_vacancies 
          (position_title, partner_name, target_city, max_age, min_education, quota, status) 
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
          v
        );
        insertedCount++;
      }
    }
    console.log(`[SEED] Multi-position vacancies synced (${insertedCount} newly inserted).`);

    const legacyTitles = [
      'Customer Service Rep',
      'Teknisi Jaringan Fiber',
      'Admin Logistik Gudang',
      'Security Guard',
      'Administrasi Sistem Operasi',
      'Sales Promotor'
    ];
    await conn.query(
      `DELETE FROM job_vacancies
       WHERE position_title IN (?)
         AND id NOT IN (SELECT DISTINCT vacancy_id FROM candidates)`,
      [legacyTitles]
    );

    const defaultUsers = [
      [
        'hrd_kam',
        hashPassword('KamHrd#2026'),
        'Retno Dwi Kurniati',
        'hrd@kam-recruit.local',
        'Staf HRD',
        ''
      ],
      [
        'pimpinan_kam',
        hashPassword('KamPimpinan#2026'),
        'Iing Ariesta Sari',
        'pimpinan@kam-recruit.local',
        'Pimpinan',
        ''
      ]
    ];

    for (const u of defaultUsers) {
      const [uRows] = await conn.query('SELECT id FROM users WHERE username = ?', [u[0]]);
      if (uRows.length === 0) {
        await conn.query(
          `INSERT INTO users (username, password_hash, full_name, email, role, position_title, is_active)
           VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
          u
        );
        console.log(`[SEED] Created default user '${u[0]}' (${u[4]}).`);
      } else {
        await conn.query(
          `UPDATE users SET full_name = ?, role = ?, position_title = ? WHERE username = ?`,
          [u[2], u[4], u[5], u[0]]
        );
      }
    }
  } catch (err) {
    console.error('[MIGRATION/SEED ERROR]', err);
    throw err;
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  runMigrationAndSeed()
    .then(() => {
      console.log('[DONE] Migration and Seed complete.');
      process.exit(0);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

module.exports = runMigrationAndSeed;

