# KAM RECRUIT
## Sistem Manajemen Rekrutmen Tenaga Kerja Outsourcing
### PT Kinarya Alihdaya Mandiri (PT KAM)

---

Aplikasi terpadu pengelolaan seleksi pelamar alihdaya (*outsourcing*) PT Kinarya Alihdaya Mandiri yang mengintegrasikan penyatuan multi-file CSV pelamar dari portal Glints ke satu master data (`Belum Disortir`), penyaringan manual oleh HRD, penjadwalan serentak 8 slot/hari dan komunikasi WhatsApp formal non-emoji, evaluasi wawancara HRD kualitatif (*Lolos Seleksi HRD / Tidak Lolos*), master data permintaan mitra rekanan (*Job Vacancies CRUD*), grafik analitik bulanan dinamis MySQL, kontrol akses RBAC (`Staf HRD` & `Pimpinan`), serta ekspor rekapitulasi Excel (`.xlsx`) per mitra dan dua tahap.

---

## Tumpukan Teknologi (Tech Stack)

* **Runtime & Framework**: Node.js (LTS v20+) & Express.js
* **Basis Data**: MySQL 8.0 (Engine InnoDB dengan Transaksi ACID)
* **Pustaka Backend**:
  * `exceljs`: Parser multi-format berkas ekspor Glints (18 kolom `.csv` per posisi / gabungan `glints_all_posisi.csv` serta kompatibilitas template 28 kolom) dan generator berkas Excel `.xlsx` rekapitulasi
  * `multer`: Penanganan unggahan satu maupun banyak berkas sekaligus (*multi-file CSV/XLSX upload*)
  * `mysql2`: Pool koneksi dan transaksi basis data
  * `cors` & `helmet`: Pengamanan header HTTP dan kontrol domain
* **Frontend Architecture**:
  * Modular Component-Based Views (`public/components/` & `public/js/`)
  * Layout compiler otomatis (`src/utils/viewAssembler.js`)
  * Standar desain **Apple Human Interface Guidelines (HIG)**
  * Tailwind CSS & Vanilla JavaScript modern
  * Client-Server HTML5 History API Routing (`pushState` & `popstate`)
* **Kontainerisasi & Proksi**: Docker, Docker Compose & Nginx Reverse Proxy
* **Pipeline Otomasi**: GitHub Actions Workflow (Linting, Testing, Trivy Scan, SSH Continuous Deployment)

---

## Arsitektur Rute Antarmuka (Dedicated URL Routing)

Sistem mengadopsi perutean *Dedicated URL Routing* yang memungkinkan setiap modul diakses langsung via URL spesifik (*deep-linking*), mendukung penyegaran peramban (*refresh*), serta kompatibel dengan tombol riwayat peramban (*Back / Forward*):

| Alamat URL Peramban | Modul Antarmuka | Fungsi Utama |
| :--- | :--- | :--- |
| `http://localhost:3000/dashboard` | Dashboard & Funnel | Metrik KPI real-time & grafik rekapitulasi rekrutmen bulanan (Jan-Des) |
| `http://localhost:3000/pelamar` | Data Pelamar | Master Data Pelamar, sortir administratif otomatis, dan dossier CV |
| `http://localhost:3000/interview` | Jadwal & Follow-up | Pelacakan konfirmasi wawancara & integrasi template WhatsApp resmi |
| `http://localhost:3000/rekapitulasi` | Rekapitulasi Dua Tahap | Matriks rekapitulasi kelulusan Tahap I & Tahap II serta ekspor CSV |
| `http://localhost:3000/mitra` | Master Mitra & Lowongan | CRUD permintaan mitra aktif & ekspor Excel (.xlsx) kandidat lolos HRD per posisi |
| `http://localhost:3000/pengguna` | Manajemen Pengguna | Pengelolaan akun `Staf HRD` & `Pimpinan` khusus peran Pimpinan |

---

## Modul Utama Sistem

1. **Dashboard & Analitik Rekrutmen Bulanan**:
   * Menampilkan 4 KPI utama: Total Pelamar, Lolos Sortir, Terkonfirmasi Interview, dan Kandidat Siap Mitra.
   * Grafik visualisasi rekrutmen 12 bulan (Januari hingga Desember) yang 100% dinamis dihitung melalui agregasi SQL riil dari tabel `candidates` tanpa data fiktif atau hardcoded.

2. **Master Data Pelamar Terpusat (Penyatuan Multi-File CSV & Sortir Tahap I)**:
   * Penyatuan 1 atau beberapa berkas ekspor Glints `.csv`/`.xlsx` yang terpisah per posisi (*multi-file upload*) ke dalam satu basis data terpusat.
   * Pencocokan otomatis kolom `Job Title` terhadap 8 posisi lowongan aktif (`Administrasi Support`, `Technical Support`, `Sales Marketing`, `Team Leader Sales`, `Customer Engineer`, `Operator Mekanik`, `Security Pria`, `Security Wanita`).
   * Seluruh pelamar masuk dengan status default `Belum Disortir` untuk ditinjau & disaring manual oleh HRD tanpa kehilangan kandidat, dilengkapi pratinjau dossier CV di modal.

3. **Jadwal & Komunikasi WhatsApp Formal**:
   * Pemantauan status kehadiran wawancara: *Bersedia Hadir*, *Menolak*, atau *Reschedule*.
   * Generator pesan WhatsApp bisnis otomatis tanpa emoji berbasis tautan `https://wa.me/`.

4. **Rekapitulasi Dua Tahap (Single Master Database)**:
   * Sinkronisasi status seleksi administratif (Tahap I) dan wawancara HRD (Tahap II) dalam satu sumber kebenaran data (*Single Source of Truth*).
   * Fitur ekspor laporan hasil seleksi ke format spreadsheet CSV.

5. **Master Mitra Rekanan & Ekspor Rekap Per Posisi**:
   * **Permintaan Mitra Aktif (CRUD Penuh)**:
     * Pengelolaan kuota lowongan posisi dari perusahaan mitra (PT Telkom Akses, Indonusa Telemedia, Logistik Prima, dll.).
     * Operasi Tambah, Edit, Ubah Status Cepat (Dibuka / Ditutup / Arsip), dan Hapus dengan proteksi relasi pelamar.
     * 4 Mini KPI Cards pemantauan target kuota dan rasio pemenuhan penempatan.
   * **Ekspor Rekap Excel (.xlsx) Per Mitra & Posisi**:
     * Tombol `Rekap .xlsx` pada setiap baris tabel Master Mitra untuk mengunduh daftar kandidat yang strictly **Lolos Seleksi HRD** sesuai mitra dan posisi tersebut, siap dikirim manual kepada mitra.

---

## Struktur Direktori Proyek

```text
kam-recruit/
├── src/
│   ├── app.js                   # Inisialisasi Express, routing modul & assembler
│   ├── server.js                # Entry point server (port 3000)
│   ├── config/
│   │   └── database.js          # Pool koneksi MySQL 8.0 (mysql2/promise)
│   ├── controllers/
│   │   ├── applicantController.js      # Ingesti multi-CSV & Master Data Pelamar
│   │   ├── authController.js           # Login, logout, dan verifikasi sesi JWT
│   │   ├── communicationController.js  # Jadwal serentak, WA & Konfirmasi Respon
│   │   ├── dashboardController.js      # Metrik KPI & Agregasi Bulanan Dinamis
│   │   ├── interviewController.js      # Evaluasi Wawancara HRD & Audit Log
│   │   ├── recapController.js          # Rekapitulasi Tahap I/II & Ekspor Excel
│   │   ├── userController.js           # Manajemen Pengguna (khusus Pimpinan)
│   │   └── vacancyController.js        # RESTful CRUD Permintaan Mitra (Lowongan)
│   ├── database/
│   │   ├── schema.sql           # Skema DDL tabel relasional MySQL
│   │   └── seed.js              # Inisialisasi struktur dan data master lowongan
│   ├── middlewares/
│   │   ├── auth.js              # Verifikasi JWT & pembatasan hak akses peran (RBAC)
│   │   └── upload.js            # Middleware Multer (Unggah tunggal & multi-file CSV/Excel)
│   ├── models/                  # Lapisan akses data MySQL (Candidate, Vacancy, Assessment, AuditLog, User)
│   ├── routes/
│   │   ├── applicantRoutes.js   # Rute API /api/v1/applicants (impor multi-file & sortir)
│   │   ├── authRoutes.js        # Rute API /api/v1/auth
│   │   ├── communicationRoutes.js # Rute API /api/v1/candidates
│   │   ├── dashboardRoutes.js   # Rute API /api/v1/dashboard
│   │   ├── recapRoutes.js       # Rute API /api/v1/recapitulation
│   │   ├── userRoutes.js        # Rute API /api/v1/users
│   │   └── vacancyRoutes.js     # Rute API /api/v1/vacancies (CRUD Lowongan)
│   ├── services/
│   │   ├── authService.js       # Hash scrypt & penandatanganan JWT HS256
│   │   ├── glintsParser.js      # Parser multi-format Glints (18 kolom & 28 kolom legacy)
│   │   └── waService.js         # Template pesan WhatsApp formal non-emoji
│   └── utils/
│       └── viewAssembler.js     # Compiler modular HTML components ke index.html
├── public/
│   ├── components/              # Komponen Antarmuka Terisolasi
│   │   ├── header.html          # Top bar, logo KAM, menu profil/keluar
│   │   ├── login-overlay.html   # Tampilan autentikasi pengguna berbasis JWT
│   │   ├── sidebar.html         # Navigasi utama samping desktop berbasis peran RBAC
│   │   ├── tab-dashboard.html   # Tampilan dashboard & grafik bulanan Jan-Des
│   │   ├── tab-pelamar.html     # Master data pelamar Glints & sortir manual
│   │   ├── tab-interview.html   # Jadwal serentak 8 slot/hari & preview WA
│   │   ├── tab-rekapitulasi.html# Rekapitulasi dua tahap & ekspor Excel
│   │   ├── tab-penyerahan.html  # Master mitra CRUD & ekspor Excel per posisi
│   │   ├── tab-pengguna.html    # Manajemen akun pengguna (Pimpinan)
│   │   ├── modals.html          # Modal Dossier, Penilaian, Impor, Lowongan, Jadwal, Pengguna
│   │   ├── toast.html           # Komponen notifikasi mengambang
│   │   └── mobile-nav.html      # Dock bar navigasi melayang khusus layar ponsel
│   ├── js/                      # Modul Skrip Klien Terisolasi
│   │   ├── app.js               # Router HTML5, interceptor JWT, dan state global
│   │   ├── dashboard.js         # Pengambil metrik real-time & perender grafik
│   │   ├── interview.js         # Logika jadwal serentak & template WhatsApp
│   │   ├── modals.js            # Penanganan interaksi dialog modal
│   │   ├── pelamar.js           # Filter dinamis, sortir manual, & tabel pelamar
│   │   ├── pengguna.js          # Logika manajemen pengguna RBAC
│   │   ├── penyerahan.js        # Logika CRUD lowongan mitra & ekspor Excel per mitra
│   │   └── rekapitulasi.js      # Pengalih fase rekapitulasi & ekspor berkas
│   ├── index.template.html      # Shell layout induk arsitektur komponen
│   └── index.html               # Berkas antarmuka terkompilasi siap saji
├── sample_data/
│   ├── glints_all_posisi.csv        # Gabungan 80 kandidat Glints lintas 8 posisi (18 kolom)
│   └── glints_per_posisi/           # 8 berkas CSV terpisah per posisi (10 kandidat/file)
├── tests/
│   ├── applicantApi.test.js
│   ├── auth.test.js
│   ├── database.test.js
│   ├── frontendIntegration.test.js
│   ├── glintsParser.test.js
│   ├── interviewController.test.js
│   ├── recapController.test.js
│   ├── server.test.js
│   └── waService.test.js
├── .agents/rules/pstack.md      # Aturan rekayasa pstack aktif untuk agen kode
├── agents.md                    # Panduan referensi pstack
├── docker/
│   └── nginx/
│       └── nginx.conf           # Konfigurasi reverse proxy & cache Nginx
├── uploads/                     # Direktori penyimpanan runtime berkas unggahan
├── .github/
│   └── workflows/
│       └── ci-cd.yml            # Pipeline CI/CD GitHub Actions
├── Dockerfile                   # Multi-stage Docker build (node:20-alpine)
├── docker-compose.yml           # Orkestrasi kontainer (nginx, app, db)
├── .env.example                 # Template variabel lingkungan
├── package.json
└── README.md
```

---

## Panduan Memulai (Quick Start)

### 1. Prasyarat Sistem
* Node.js v20 LTS atau versi yang lebih baru
* MySQL Server 8.0 aktif pada port 3306 (atau via Laragon / XAMPP / Docker)

### 2. Pemasangan Dependensi
```bash
cd kam-recruit
npm install
```

### 3. Konfigurasi Variabel Lingkungan
Salin file `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Sesuaikan kredensial koneksi basis data (`DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).

### 4. Migrasi & Seeder Database
Jalankan skrip migrasi untuk membuat seluruh tabel dan data lowongan mitra default:
```bash
node src/database/seed.js
```

### 5. Menjalankan Server Aplikasi
* **Mode Produksi**:
  ```bash
  npm start
  ```
* **Mode Pengembangan (Hot Reload)**:
  ```bash
  npm run dev
  ```
Akses aplikasi melalui peramban: **`http://localhost:3000`**

### 6. Akun Login Default (Hasil Seeder)
Setelah menjalankan `node src/database/seed.js`, dua akun bawaan berikut otomatis tersedia untuk masuk ke sistem:

| Peran (*Role*) | Username | Password | Email | Hak Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Staf HRD** | `hrd_kam` | `KamHrd#2026` | `hrd@kam-recruit.local` | Akses penuh operasional rekrutmen (impor CSV Glints, sortir, WA, evaluasi wawancara, rekapitulasi, CRUD master mitra & ekspor Excel per mitra) |
| **Pimpinan** | `pimpinan_kam` | `KamPimpinan#2026` | `pimpinan@kam-recruit.local` | Akses pemantauan eksekutif (*read-only* Dashboard & Rekapitulasi) serta manajemen akun pengguna |

---

## Pengujian Otomatis (Automated Testing)

Jalankan seluruh suite pengujian otomatis Jest (10 test suites, 35 unit & integration tests):
```bash
npm test
```

Seluruh pengujian mencakup verifikasi autentikasi RBAC, kesehatan server, parser 8 berkas CSV terpisah Glints (80 kandidat), impor penggabungan multi-file ke MySQL, logika penyortiran administratif, gateway WhatsApp non-emoji, evaluasi wawancara HRD, ekspor rekap Excel (.xlsx) lengkap maupun per mitra/posisi, koneksi basis data, dan integritas penyajian antarmuka klien.

---

## Menjalankan via Docker Compose

Untuk menjalankan seluruh ekosistem kontainer terisolasi (Nginx, Express, MySQL, Redis):
```bash
docker compose up -d --build
```
Akses aplikasi melalui web server Nginx pada: **`http://localhost`** (Port 80).
Layanan backend akan secara otomatis terhubung ke kontainer MySQL dengan persistent volume data.
