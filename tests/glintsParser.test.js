const { parseGlintsExcel } = require('../src/services/glintsParser');
const fs = require('fs');
const path = require('path');

describe('Glints Parser Service (8 Separate Position CSV Files)', () => {
  const perPosisiDir = path.resolve(__dirname, '../sample_data/glints_per_posisi');

  it('harus menemukan tepat 8 berkas CSV terpisah per posisi dengan masing-masing 10 kandidat (total 80)', async () => {
    const files = fs.readdirSync(perPosisiDir).filter(f => f.endsWith('.csv'));
    expect(files.length).toEqual(8);

    const allCandidates = [];
    for (const file of files) {
      const parsed = await parseGlintsExcel(path.join(perPosisiDir, file));
      expect(parsed.length).toEqual(10);
      allCandidates.push(...parsed);
    }

    expect(allCandidates.length).toEqual(80);
    const uniquePositions = [...new Set(allCandidates.map(c => c.appliedPosition))];
    expect(uniquePositions.sort()).toEqual([
      'Administrasi Support',
      'Customer Engineer',
      'Operator Mekanik',
      'Sales Marketing',
      'Security Pria',
      'Security Wanita',
      'Team Leader Sales',
      'Technical Support'
    ]);
  });

  it('harus mengekstrak tanggal melamar, gender, pendidikan, dan pengalaman secara akurat dari CSV terpisah', async () => {
    const adminCsv = path.join(perPosisiDir, 'glints_administrasi_support.csv');
    const adminList = await parseGlintsExcel(adminCsv);

    const rani = adminList.find(c => c.fullName === 'Rani Puspitasari');
    expect(rani).toBeDefined();
    expect(rani.appliedAt).toEqual('2026-11-17');
    expect(rani.appliedPosition).toEqual('Administrasi Support');
    expect(rani.educationDegree).toEqual('S1');
    expect(rani.studyMajor).toEqual('Manajemen');
    expect(rani.campusName).toEqual('Universitas Dian Nuswantoro');
    expect(rani.domicileCity).toEqual('Semarang');

    const secPriaList = await parseGlintsExcel(path.join(perPosisiDir, 'glints_security_pria.csv'));
    expect(secPriaList.every(c => c.gender === 'Laki-laki')).toBe(true);

    const secWanitaList = await parseGlintsExcel(path.join(perPosisiDir, 'glints_security_wanita.csv'));
    expect(secWanitaList.every(c => c.gender === 'Perempuan')).toBe(true);
  });

  it('harus menolak berkas CSV yang tidak memiliki kolom wajib Glints (BB-09)', async () => {
    const os = require('os');
    const badCsvPath = path.join(os.tmpdir(), `invalid_glints_${Date.now()}.csv`);
    fs.writeFileSync(badCsvPath, 'Nama_Salah,Kota_Salah\nBudi,Semarang\n', 'utf-8');
    try {
      await expect(parseGlintsExcel(badCsvPath)).rejects.toMatchObject({
        statusCode: 400
      });
    } finally {
      if (fs.existsSync(badCsvPath)) fs.unlinkSync(badCsvPath);
    }
  });

  it('harus menolak baris CSV dengan nama pelamar kosong atau nomor HP kurang dari 10 digit (Equivalence Invalid)', async () => {
    const os = require('os');
    const invalidRowCsv = path.join(os.tmpdir(), `invalid_row_glints_${Date.now()}.csv`);
    const csvContent = [
      'Job Title,Application Date,First Name,Last Name,Email,Phone,Years of Experience,City,Education Level,School',
      'Administrasi Support,2026-11-18,,,kosong.nama@gmail.com,+628123,2 tahun,Semarang,S1,Manajemen at UDINUS'
    ].join('\n');
    fs.writeFileSync(invalidRowCsv, csvContent, 'utf-8');
    try {
      await expect(parseGlintsExcel(invalidRowCsv)).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringMatching(/nama pelamar wajib diisi.*nomor telepon/i)
      });
    } finally {
      if (fs.existsSync(invalidRowCsv)) fs.unlinkSync(invalidRowCsv);
    }
  });
});
