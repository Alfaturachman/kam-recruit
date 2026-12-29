const crypto = require('crypto');
const ExcelJS = require('exceljs');

function cleanCellValue(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'object') {
    if (val.text) return String(val.text).trim() || null;
    if (val.result) return String(val.result).trim() || null;
    if (val.richText) return val.richText.map(r => r.text).join('').trim() || null;
    if (val instanceof Date) return val.toISOString().split('T')[0];
  }
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

function normalizeEducationDegree(raw) {
  if (!raw) return 'SMA/SMK';
  const val = String(raw).trim().toLowerCase();
  if (val.includes('bachelor') || val.includes('s1') || val.includes('sarjana')) return 'S1';
  if (val.includes('associate') || val.includes('diploma') || val.includes('d3')) return 'D3';
  if (val.includes('master') || val.includes('s2') || val.includes('magister')) return 'S2';
  if (val.includes('sma') || val.includes('smk') || val.includes('high school')) return 'SMA/SMK';
  return String(raw).trim();
}

function normalizeGender(raw) {
  if (!raw) return null;
  const val = String(raw).trim().toUpperCase();
  if (val === 'MALE' || val === 'LAKI-LAKI' || val === 'PRIA') return 'Laki-laki';
  if (val === 'FEMALE' || val === 'PEREMPUAN' || val === 'WANITA') return 'Perempuan';
  return null;
}

const MONTH_NUM_MAP = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5,
  jun: 6, jul: 7, agu: 8, aug: 8, sep: 9,
  okt: 10, oct: 10, nov: 11, des: 12, dec: 12
};

function computePeriodDurationLabel(periodRaw) {
  if (!periodRaw) return null;
  const cleanPeriod = String(periodRaw).trim();
  const rangeMatch = cleanPeriod.match(/^([A-Za-z]+)\s+(\d{4})\s*-\s*([A-Za-z]+)\s+(\d{4})$/);
  if (!rangeMatch) return cleanPeriod;

  const startM = MONTH_NUM_MAP[rangeMatch[1].toLowerCase()];
  const startY = parseInt(rangeMatch[2], 10);
  const endM = MONTH_NUM_MAP[rangeMatch[3].toLowerCase()];
  const endY = parseInt(rangeMatch[4], 10);
  if (!startM || !endM || isNaN(startY) || isNaN(endY)) return cleanPeriod;

  const totalMonths = Math.max(1, (endY - startY) * 12 + (endM - startM) + 1);
  const years = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;

  let durText = '';
  if (years > 0 && remMonths > 0) durText = `${years} tahun ${remMonths} bulan`;
  else if (years > 0) durText = `${years} tahun`;
  else durText = `${totalMonths} bulan`;

  return `${durText} (${cleanPeriod})`;
}

function parseGlintsAtEntry(raw) {
  if (!raw) return { title: null, institution: null, period: null, durationLabel: null };
  const dateRegex = /,\s*((?:(?:Jan|Feb|Mar|Apr|Mei|May|Jun|Jul|Agu|Aug|Sep|Okt|Oct|Nov|Des|Dec)\s+\d{4}|\d{4}).*)$/i;
  const dateMatch = String(raw).match(dateRegex);
  const period = dateMatch ? dateMatch[1].trim() : null;
  const strippedDate = String(raw).replace(dateRegex, '').trim();
  const atMatch = strippedDate.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    return {
      title: atMatch[1].trim(),
      institution: atMatch[2].trim(),
      period,
      durationLabel: computePeriodDurationLabel(period)
    };
  }
  return {
    title: null,
    institution: strippedDate,
    period,
    durationLabel: computePeriodDurationLabel(period)
  };
}

function formatExperienceLabel(raw) {
  const parsed = parseGlintsAtEntry(raw);
  if (parsed.title && parsed.institution) {
    return `${parsed.title} (${parsed.institution})`;
  }
  return parsed.institution || cleanCellValue(raw);
}

function extractAge(raw) {
  if (!raw) return 0;
  const match = String(raw).match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function normalizeExperienceDuration(raw) {
  if (!raw || String(raw).trim() === '0') return 'Fresh Graduate';
  const str = String(raw).trim();
  const match = str.match(/^(\d+)\s+years?,\s*(\d+)\s+months?$/i);
  if (match) {
    const years = parseInt(match[1], 10);
    const months = parseInt(match[2], 10);
    return months === 0 ? `${years} tahun` : `${years} tahun ${months} bulan`;
  }
  return str;
}

function parseStandardGlintsRow(getVal, rowNumber, rowErrors) {
  const appliedPosition = getVal('job title');
  const firstName = getVal('first name');
  const lastName = getVal('last name');
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim() || null;
  const email = getVal('email');
  const phoneRaw = getVal('phone');

  // Skip completely empty trailing rows
  if (!appliedPosition && !fullName && !email && !phoneRaw) return null;

  const missingOrInvalid = [];
  if (!fullName) {
    missingOrInvalid.push('nama pelamar wajib diisi');
  }
  const phoneDigits = String(phoneRaw || '').replace(/\D/g, '');
  if (!phoneRaw || phoneDigits.length < 10 || phoneDigits.length > 15) {
    missingOrInvalid.push(`nomor telepon '${phoneRaw || '-'}' tidak valid (harus 10-15 digit angka)`);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    missingOrInvalid.push(`format email '${email || '-'}' tidak valid`);
  }

  if (missingOrInvalid.length > 0) {
    if (Array.isArray(rowErrors)) {
      rowErrors.push(`Baris ${rowNumber}: ${missingOrInvalid.join('; ')}`);
    }
    return null;
  }

  const locationDetail = getVal('city');
  const domicileCity = locationDetail ? locationDetail.split(',')[0].trim() : 'Semarang';

  const schoolRaw = getVal('school');
  const firstSchool = schoolRaw ? schoolRaw.split('|')[0].trim() : null;
  const parsedSchool = parseGlintsAtEntry(firstSchool);

  const yearsExpRaw = getVal('years of experience');
  const totalExperienceLabel = normalizeExperienceDuration(yearsExpRaw);

  const lastPosRaw = getVal('last position');
  const companyRaw = getVal('company');
  const companyEntries = companyRaw
    ? companyRaw.split('|').map(s => s.trim()).filter(Boolean)
    : [];

  const respRaw = getVal('responsibilities');
  const respBlocks = respRaw
    ? respRaw.split('|').map(s => s.trim())
    : [];

  const buildExpObj = (rawEntry, respIdx, fallbackDuration) => {
    const parsed = parseGlintsAtEntry(rawEntry);
    const respStr = respIdx >= 0 && respBlocks[respIdx] ? respBlocks[respIdx] : '';
    const responsibilities = respStr
      ? respStr.split(';').map(s => s.trim()).filter(Boolean)
      : [];
    return {
      raw: rawEntry,
      positionTitle: parsed.title || parsed.institution || 'Staf',
      companyName: parsed.title ? (parsed.institution || '-') : '-',
      durationLabel: parsed.durationLabel || fallbackDuration || totalExperienceLabel,
      responsibilities
    };
  };

  let experiencesList = [];
  if (companyEntries.length > 0) {
    const mapped = companyEntries.map((entry, idx) =>
      buildExpObj(entry, idx, idx === companyEntries.length - 1 ? totalExperienceLabel : null)
    );
    const latestIdx = lastPosRaw ? mapped.findIndex(e => e.raw === lastPosRaw) : mapped.length - 1;
    if (latestIdx >= 0) {
      const latestItem = mapped[latestIdx];
      const olderItems = mapped.filter((_, idx) => idx !== latestIdx).reverse();
      experiencesList = [latestItem, ...olderItems].map(({ positionTitle, companyName, durationLabel, responsibilities }) => ({
        positionTitle,
        companyName,
        durationLabel,
        responsibilities
      }));
    } else if (lastPosRaw) {
      const latestObj = buildExpObj(lastPosRaw, respBlocks.length - 1, totalExperienceLabel);
      experiencesList = [
        {
          positionTitle: latestObj.positionTitle,
          companyName: latestObj.companyName,
          durationLabel: latestObj.durationLabel,
          responsibilities: latestObj.responsibilities
        },
        ...mapped.reverse().map(({ positionTitle, companyName, durationLabel, responsibilities }) => ({
          positionTitle,
          companyName,
          durationLabel,
          responsibilities
        }))
      ];
    }
  } else if (lastPosRaw) {
    const latestObj = buildExpObj(lastPosRaw, 0, totalExperienceLabel);
    experiencesList = [{
      positionTitle: latestObj.positionTitle,
      companyName: latestObj.companyName,
      durationLabel: latestObj.durationLabel,
      responsibilities: latestObj.responsibilities
    }];
  }

  const lastExperience = lastPosRaw
    ? formatExperienceLabel(lastPosRaw)
    : (companyEntries[0] ? formatExperienceLabel(companyEntries[0]) : null);

  const pastEntries = lastPosRaw
    ? companyEntries.filter(entry => entry !== lastPosRaw)
    : companyEntries.slice(1);
  const pastExperience = pastEntries.length > 0
    ? pastEntries.map(formatExperienceLabel).join('\n')
    : null;

  const idSeed = `${appliedPosition || ''}|${email || fullName}`;
  const glintsApplicantId = getVal('glints applicant id')
    || `glints-${crypto.createHash('sha1').update(idSeed).digest('hex').slice(0, 20)}`;

  return {
    glintsApplicantId,
    appliedAt: getVal('application date'),
    appliedPosition,
    targetPartner: null,
    fullName: fullName || '-',
    phone: getVal('phone') || '-',
    email: email || '-',
    age: extractAge(getVal('age')),
    gender: normalizeGender(getVal('gender')),
    domicileCity,
    locationDetail,
    willingToRelocate: false,
    expectedSalary: getVal('expected salary range'),
    educationDegree: normalizeEducationDegree(getVal('education level')),
    studyMajor: parsedSchool.title,
    campusName: parsedSchool.institution || '-',
    gpa: null,
    totalExperienceLabel,
    lastExperience,
    pastExperience,
    experiencesList,
    skillsText: getVal('skills'),
    jobPreferences: appliedPosition,
    aboutMe: lastExperience
      ? `${lastExperience} • Pengalaman ${totalExperienceLabel}`
      : `Pelamar posisi ${appliedPosition || 'umum'} via Glints.`,
    organizationExp: null,
    screeningAnswers: { yearsInField: yearsExpRaw },
    glintsProfileUrl: null,
    resumeFileUrl: null
  };
}

function parseLegacyDummyRow(row) {
  const glintsId = cleanCellValue(row.getCell(1).value);
  const fullName = cleanCellValue(row.getCell(5).value);
  if (!glintsId && !fullName) return null;

  const gpaRaw = cleanCellValue(row.getCell(17).value);
  let gpa = null;
  if (gpaRaw) {
    const num = parseFloat(String(gpaRaw).replace(',', '.'));
    if (!isNaN(num)) gpa = num;
  }

  const relocateVal = cleanCellValue(row.getCell(12).value);
  const willingToRelocate = Boolean(
    relocateVal && (relocateVal.toLowerCase().includes('ya') || relocateVal.toLowerCase().includes('yes'))
  );

  return {
    glintsApplicantId: glintsId,
    appliedAt: cleanCellValue(row.getCell(2).value),
    appliedPosition: cleanCellValue(row.getCell(3).value),
    targetPartner: cleanCellValue(row.getCell(4).value),
    fullName,
    phone: cleanCellValue(row.getCell(6).value) || '-',
    email: cleanCellValue(row.getCell(7).value) || '-',
    age: extractAge(cleanCellValue(row.getCell(8).value)),
    gender: normalizeGender(cleanCellValue(row.getCell(9).value)) || cleanCellValue(row.getCell(9).value),
    domicileCity: cleanCellValue(row.getCell(10).value) || 'Semarang',
    locationDetail: cleanCellValue(row.getCell(11).value),
    willingToRelocate,
    expectedSalary: cleanCellValue(row.getCell(13).value),
    educationDegree: normalizeEducationDegree(cleanCellValue(row.getCell(14).value)),
    studyMajor: cleanCellValue(row.getCell(15).value),
    campusName: cleanCellValue(row.getCell(16).value) || '-',
    gpa,
    totalExperienceLabel: cleanCellValue(row.getCell(18).value),
    lastExperience: cleanCellValue(row.getCell(19).value),
    pastExperience: cleanCellValue(row.getCell(20).value),
    skillsText: cleanCellValue(row.getCell(21).value),
    jobPreferences: cleanCellValue(row.getCell(22).value),
    aboutMe: cleanCellValue(row.getCell(23).value),
    organizationExp: cleanCellValue(row.getCell(24).value),
    screeningAnswers: {
      yearsInField: cleanCellValue(row.getCell(25).value),
      canStartImmediately: cleanCellValue(row.getCell(26).value)
    },
    glintsProfileUrl: cleanCellValue(row.getCell(27).value),
    resumeFileUrl: cleanCellValue(row.getCell(28).value)
  };
}

// Supports both current Glints CSV/XLSX exports and the legacy 28-column template.
async function parseGlintsExcel(filePath) {
  const workbook = new ExcelJS.Workbook();
  const ext = filePath.split('.').pop().toLowerCase();

  if (ext === 'csv') {
    await workbook.csv.readFile(filePath);
  } else {
    await workbook.xlsx.readFile(filePath);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('Lembar kerja kosong atau tidak ditemukan pada berkas Glints.');
  }

  const headerMap = {};
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    const headerName = cleanCellValue(cell.value);
    if (headerName) headerMap[headerName.toLowerCase()] = colNumber;
  });

  const isStandardExport = Boolean(headerMap['job title'] && headerMap['first name']);
  const isLegacyExport = Boolean(headerMap['glints applicant id'] && headerMap['nama lengkap']);

  if (!isStandardExport && !isLegacyExport) {
    const err = new Error('Format berkas tidak valid: kolom wajib Glints (Job Title dan First Name) tidak ditemukan pada baris header.');
    err.statusCode = 400;
    throw err;
  }

  const candidates = [];
  const rowErrors = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const candidateData = isStandardExport
      ? parseStandardGlintsRow((colName) => {
          const colIdx = headerMap[colName];
          return colIdx ? cleanCellValue(row.getCell(colIdx).value) : null;
        }, rowNumber, rowErrors)
      : parseLegacyDummyRow(row);

    if (candidateData) {
      candidates.push(candidateData);
    }
  });

  if (rowErrors.length > 0) {
    const preview = rowErrors.slice(0, 3).join(' | ');
    const more = rowErrors.length > 3 ? ` (+${rowErrors.length - 3} baris lainnya)` : '';
    const err = new Error(`Validasi data pelamar gagal pada ${preview}${more}.`);
    err.statusCode = 400;
    throw err;
  }

  return candidates;
}

module.exports = {
  parseGlintsExcel,
  normalizeEducationDegree
};
