# SYSTEM ARCHITECTURE & INFRASTRUCTURE DOCUMENT
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Tanggal Rilis | Klasifikasi | Arsitek Sistem |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ARC-KAM-04** | **2.1.0** | Final Disetujui | 31 Oktober 2026 | Dokumen Arsitektur Perangkat Lunak | Tim Pengembang Kerja Praktek |

---

## 1. Arsitektur Sistem Tingkat Tinggi (*High-Level Architecture*)

Sistem **KAM Recruit** dirancang menggunakan arsitektur berlapis (*Layered Client-Server Architecture*) yang memisahkan lapisan presentasi antarmuka klien, gerbang proksi, server aplikasi backend berbasis **Node.js (Express.js)**, dan penyimpanan data terpusat (*Separation of Concerns*).

```mermaid
graph TB
    subgraph Klien / Antarmuka Pengguna
        HRD["Staf HRD (Web Browser)"]
        Pimpinan["Pimpinan PT KAM (Web Browser)"]
        UIUX["public/components/ & public/js/ (Modular Frontend SPA Client)"]
    end

    subgraph Gerbang Akses & Keamanan
        Nginx["Reverse Proxy Nginx (SSL/TLS 1.3 Termination, Gzip/Brotli, Rate Limiting)"]
    end

    subgraph Lapisan Aplikasi Backend (Express.js Core Engine)
        Router["Express REST API Router (/api/v1)"]
        AuthMW["Auth & RBAC Middleware (JWT + scrypt)"]
        UploadHandler["Multer Multi-File Upload Middleware (CSV/Excel)"]
        GlintsParser["Glints Multi-Format Parser (exceljs - 18 Kolom & Legacy 28 Kolom)"]
        WAModule["Modul Jadwal Serentak & WhatsApp Gateway"]
        AssessmentEngine["Modul Keputusan Wawancara HRD (Tahap II - Dropdown)"]
        ExcelExporter["Recap & Per-Partner Excel Exporter (exceljs)"]
        AuditLogger["Layanan Audit Trail & Activity Logger"]
    end

    subgraph Lapisan Penyimpanan Data
        DB[(Master Database Relasional: MySQL 8.0 InnoDB)]
        FileStorage[(Penyimpanan Berkas Unggahan: /app/uploads/)]
    end

    subgraph Integrasi Eksternal
        Glints["Portal Glints (File Ekspor .csv / .xlsx)"]
        WAWeb["WhatsApp Desktop / Web API Protocol"]
        Mitra["Pihak Ketiga Mitra User (Rekapitulasi Excel .xlsx)"]
    end

    HRD -->|HTTPS :443| Nginx
    Pimpinan -->|HTTPS :443| Nginx
    UIUX -.->|Kompilasi via viewAssembler| Router

    Nginx -->|Reverse Proxy :3000| Router
    Router --> AuthMW
    AuthMW --> UploadHandler
    UploadHandler --> GlintsParser
    GlintsParser --> DB
    Router --> WAModule
    Router --> AssessmentEngine
    Router --> ExcelExporter
    Router --> AuditLogger

    WAModule --> DB
    AssessmentEngine --> DB
    AuditLogger --> DB
    ExcelExporter --> DB
    UploadHandler --> FileStorage

    Glints -.->|Ekspor Pendaftaran CSV| UploadHandler
    WAModule -.->|URI Protocol| WAWeb
    ExcelExporter -.->|Ekspor Rekap .xlsx Per Mitra| Mitra
```

---

## 2. Pilihan Tumpukan Teknologi (*Technology Stack*)

Sistem dibangun menggunakan susunan teknologi modern berbasis *Full-Stack JavaScript* yang terstandarisasi, hemat sumber daya (*zero unnecessary bloat*), dan terisolasi dalam kontainer Docker:

| Lapisan (*Layer*) | Teknologi Pilihan | Peran & Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend / Antarmuka Klien** | HTML5, Tailwind CSS, Vanilla JavaScript | **Arsitektur Komponen Modular**: Template induk `public/index.template.html` merakit komponen HTML pada `public/components/` secara otomatis lewat `src/utils/viewAssembler.js` menjadi `public/index.html` yang disajikan statis oleh Express (`express.static('public')`), berstandar Apple HIG. |
| **Backend / REST API** | **Node.js (LTS v20/v22) + Express.js** | Mesin server utama (*Application Server*) yang menangani logika rekrutmen: routing API, autentikasi JWT/RBAC, validasi impor CSV, dan ekspor Excel. |
| **Paket Modul Backend** | • `express`: Framework RESTful API minimalis & cepat<br>• `multer`: Middleware multipart file upload tunggal maupun multi-file (hingga 20 CSV/Excel Glints)<br>• `exceljs`: Parser multi-format `.csv`/`.xlsx` Glints (18 kolom standar ekspor & legacy 28 kolom) serta generator rekapitulasi `.xlsx` per mitra/dua tahap<br>• `mysql2`: Driver koneksi database dengan *Connection Pool* dan transaksi ACID<br>• `helmet` & `cors`: Pengamanan header HTTP dan kontrol lintas domain<br>• `dotenv`: Manajemen konfigurasi variabel lingkungan |
| **Basis Data Relasional** | **MySQL 8.0 (Engine InnoDB)** | Menjamin integritas transaksi data secara ACID (mencegah *race condition* dan penimpaan nilai wawancara), mendukung tipe data `JSON` untuk tanggung jawab pengalaman, serta relasi ternormalisasi. |
| **Penyimpanan Berkas** | Docker Volume Storage (`/app/uploads/`) | Menyimpan berkas unggahan sementara CSV/Excel Glints yang diproses. |
| **Web Server & Reverse Proxy** | Nginx Reverse Proxy (Alpine) | Menangani terminasi SSL/TLS 1.3, kompresi aset (Brotli/Gzip), proteksi *Rate Limiting*, dan *static file caching*. |
| **Kontainerisasi Lingkungan** | **Docker & Docker Compose** | Membungkus Express.js, Nginx, MySQL, dan Redis dalam lingkungan terisolasi yang identik antara komputer pengembang (*development*) dan server produksi PT KAM. |
| **Otomasi CI/CD** | **GitHub Actions / GitLab CI** | Otomasi pengujian kode (*linting & unit testing*), pembuatan image Docker (*build & security scan*), serta penyebaran otomatis (*automated continuous deployment*) ke server PT KAM. |

---

## 3. Komponen Inti Sistem (*Core Components*)

```mermaid
flowchart TD
    subgraph Ingestion & Sorting Component
        A1[Multer Upload Handler] --> A2[Glints Excel/CSV Parser: exceljs]
        A2 --> A3[Auto-Match Job Title -> job_vacancies]
        A3 --> A4[Default Status: Belum Disortir]
        A4 --> A5[Sortir Manual HRD: Lolos Sortir / Batalkan]
    end

    subgraph Communication Component
        B1[Penjadwal Serentak 8 Slot/Hari + Template Formal Non-Emoji] --> B2[Handler Tautan WA wa.me]
        B2 --> B3[Pencatat Respons: Bersedia / Menolak / Tidak Merespons]
    end

    subgraph Scoring & Recapitulation Component
        C1[Formulir Keputusan Wawancara HRD] --> C2[Penetapan Keputusan Dropdown: Lolos / Tidak Lolos]
        C2 --> C3[Pembaruan Status: Lolos Seleksi HRD / Tidak Lolos]
        C3 --> C4[Pencatatan Riwayat Perubahan ke Audit Log]
    end

    subgraph Dossier & Export Component
        D1[Modal Dossier CV Apple HIG & Salin Profil] --> D2[Master Mitra CRUD & Rasio Kuota]
        D2 --> D3[Ekspor Excel Per Mitra / Dua Tahap: ExcelJS]
        D3 --> D4[Rekapitulasi .xlsx Siap Kirim ke Mitra]
    end
```

### 3.1 Ingesti Multi-File CSV Glints & Sortir Manual HRD
* **Input**: Satu atau beberapa file CSV/Excel Glints (`.csv` / `.xlsx`) diunggah sekaligus melalui endpoint Express `POST /api/v1/applicants/import` (field `files` hingga 20 berkas atau `file`).
* **Proses Parsing**: Pustaka `exceljs` mendeteksi header secara dinamis untuk mem-parse 18 kolom standar Glints (termasuk `Job Title`, `Application Date`, normalisasi `Education Level` ke `SMA/SMK`/`D3`/`S1`/`S2`, `Gender`, dan `Responsibilities`) sekaligus kompatibel dengan format lama 28 kolom dan *Flexible Nullable Design*. Jika target dipilih `AUTO`, setiap baris dicocokkan langsung dengan `job_vacancies.position_title` untuk menyatukan pelamar terpisah ke satu master data.
* **Kebijakan Status Awal (`Belum Disortir`)**: Seluruh pelamar hasil impor dicatat dengan `status_sortir = 'Belum Disortir'` (tidak dilakukan penyaringan otomatis saat impor) agar Staf HRD meninjau dan menyaring sendiri seluruh kandidat secara adil di Master Data Pelamar.

### 3.2 Modul Rekapitulasi Terpadu (*Integrated Recapitulation Engine*)
* Menggunakan prinsip **Satu Master Database Terpusat**:
  Tabel database `candidates` menyimpan status tahapan secara berkelanjutan tanpa duplikasi data.
* Kolom `status_sortir` (Tahap I) dan `status_hrd` (Tahap II) tersimpan dalam satu baris rekaman (*record*) yang sama, namun diproyeksikan ke antarmuka pengguna dalam tab terpisah melalui kueri bersyarat Express REST API (`GET /api/v1/recapitulation/stage1` & `stage2`), dapat dipantau secara konsisten oleh **Staf HRD** maupun **Pimpinan**.

### 3.3 Pratinjau Dossier CV & Ekspor Excel Per Mitra (`ExcelJS`)
* Membaca data pelamar lengkap dengan relasi tabel pengalaman kerja (`candidate_experiences`) dan sertifikat/ijazah (`candidate_certificates`).
* Merender pratinjau lembar profil pada modal berstandar Apple HIG dengan durasi pengalaman kerja berbahasa Indonesia serta fitur salin ringkasan profil.
* Menggunakan pustaka **`ExcelJS`** pada endpoint `GET /api/v1/recapitulation/export-excel?vacancy_id=...` untuk menghasilkan berkas `.xlsx` terformat berisi daftar kandidat `Lolos Seleksi HRD` per posisi & perusahaan mitra (atau ekspor 2 sheet gabungan bila tanpa `vacancy_id`).

---

## 4. Diagram Aliran Data (*Data Flow Diagram - DFD*)

### 4.1 DFD Level 0 (Diagram Konteks)

```mermaid
flowchart LR
    Glints[Portal Glints] -->|Berkas Ekspor Pelamar .csv / .xlsx| Sys((Sistem KAM Recruit - Express.js))
    HRD[Staf HRD PT KAM] <-->|Impor, Sortir, Jadwal WA, Keputusan & Ekspor| Sys
    Pelamar[Pelamar Kerja] <-->|Undangan & Konfirmasi WA| HRD
    Sys -->|Rekap Excel .xlsx Kandidat Lolos Per Mitra| Mitra[Pihak Ketiga Mitra User]
    Pimpinan[Pimpinan PT KAM] <-->|Monitoring Dashboard/Rekap & Kelola User| Sys
```

### 4.2 DFD Level 1 (Dekomposisi Fungsional Express API)

```mermaid
flowchart TD
    Glints[Portal Glints] -->|1.0 Multi-File CSV Glints| P1[1.0 Ingesti Data: Multer & exceljs]
    P1 -->|Simpan Default Belum Disortir| D1[(Tabel candidates)]

    HRD[Staf HRD] -->|2.0 Keputusan Sortir Manual| P2[2.0 Bulk & Single Sortir Tahap I]
    P2 -->|Update status_sortir| D1

    HRD -->|3.0 Jadwal Serentak & Tautan WA| P3[3.0 Pelacakan Komunikasi WhatsApp]
    P3 <-->|Update status_interview & schedule| D1

    HRD -->|4.0 Dropdown Keputusan HRD| P4[4.0 Penilaian Wawancara HRD]
    P4 -->|Update status_hrd| D1
    P4 -->|Catat Transaksi Perubahan| D2[(Tabel audit_logs)]

    D1 -->|5.0 Query Lolos Seleksi HRD Per Mitra| P5[5.0 Ekspor Rekap Excel: ExcelJS]
    P5 -->|File .xlsx Rapi Per Posisi/Mitra| Mitra[Pihak Ketiga Mitra Rekanan]
```

---

## 5. Arsitektur Kontainerisasi Docker (*Docker Architecture*)

Sistem dikemas ke dalam arsitektur multi-kontainer menggunakan **Docker Compose** untuk memastikan isolasi proses, keamanan jaringan lokal, dan kemudahan deployment:

```mermaid
graph TD
    subgraph Host Server (Ubuntu 22.04 LTS)
        subgraph Jaringan Terisolasi Docker: kam-network
            NginxContainer["Nginx Reverse Proxy Container (:80, :443)"]
            AppContainer["Express.js App Container (:3000)"]
            DBContainer["MySQL 8.0 Database Container (:3306)"]
            RedisContainer["Redis Cache Container (:6379)"]
        end

        subgraph Persistent Docker Volumes
            VolCV[Volume: kam_cv_storage -> /app/uploads/cv]
            VolExcel[Volume: kam_excel_storage -> /app/uploads/excels]
            VolDB[Volume: kam_db_data -> /var/lib/mysql]
        end
    end

    User[Pengguna Web Browser] -->|HTTPS :443| NginxContainer
    NginxContainer -->|Reverse Proxy HTTP :3000| AppContainer
    AppContainer -->|Internal TCP :3306| DBContainer
    AppContainer -->|Internal TCP :6379| RedisContainer
    AppContainer --> VolCV
    AppContainer --> VolExcel
    DBContainer --> VolDB
```

### 5.1 Strategi Multi-Stage Dockerfile Express.js
Aplikasi Express.js dikompilasi menggunakan strategi *multi-stage build* untuk menghasilkan image produksi berukuran sangat kecil (< 120 MB) dan bebas dari ketergantungan pengembangan (*development dependencies*):
* **Stage 1 (Builder)**: Mengunduh dependencies dan mempersiapkan bundle aset.
* **Stage 2 (Runner)**: Menggunakan base image `node:20-alpine` minimalis, mengeksekusi aplikasi di bawah pengguna non-root (`USER node`) untuk perlindungan keamanan maksimal.

---

## 6. Pipeline CI/CD (*Continuous Integration & Continuous Deployment*)

Otomasi integrasi dan pengiriman perangkat lunak diatur melalui alur **GitHub Actions Workflow** yang terbagi dalam 5 tahap (*stages*):

```mermaid
flowchart LR
    subgraph 1. Integrasi Kode
        A[Git Push / PR to main] --> B[GitHub Actions Runner]
    end

    subgraph 2. Continuous Integration
        B --> C1[Stage 1: Lint & Syntax Check]
        C1 --> C2[Stage 2: Automated Unit Test]
        C2 --> C3[Stage 3: Docker Build & Image Scan]
    end

    subgraph 3. Continuous Deployment
        C3 --> D1[Stage 4: SSH Deployment ke Server]
        D1 --> D2[Pull Image & Rolling Update]
        D2 --> D3[Stage 5: Health Check & Smoke Test]
    end

    D3 -->|Health Check 200 OK| E[Sistem Berhasil Diperbarui]
    D3 -->|Health Check Gagal| F[Otomatis Rollback ke Versi Stabil]
```

### Rincian Tahapan Pipeline CI/CD:

1. **Stage 1: Validasi Sintaks & Standar Kode (*Linting*)**:
   - Menjalankan `npm run lint` (ESLint) untuk memastikan kode Express.js mematuhi standar kebersihan kode dan tidak terdapat variabel tak terdefinisi.
2. **Stage 2: Pengujian Otomatis (*Automated Testing*)**:
   - Menjalankan `npm test` menggunakan framework **Jest** dan **Supertest** (9 suite, 32 pengujian) untuk memverifikasi endpoint dan modul kritis:
     - Endpoint import parser Glints (`POST /api/v1/applicants/import`).
     - Endpoint keputusan wawancara HRD (`PUT /api/v1/candidates/:id/hrd-assessment`).
     - Endpoint ekspor Excel per mitra/dua tahap (`GET /api/v1/recapitulation/export-excel`).
     - Kontrol akses RBAC `Staf HRD` vs `Pimpinan` (`auth.test.js`, `userRoutes.js`).
3. **Stage 3: Pengepakan Kontainer & Pemindaian Keamanan (*Docker Build & Security Scan*)**:
   - Membangun image Docker produksi.
   - Memindai image dari celah keamanan kerentanan (*CVE Vulnerabilities*) menggunakan **Trivy Vulnerability Scanner**.
4. **Stage 4: Penyebaran Otomatis (*Automated Continuous Deployment*)**:
   - Menghubungi server produksi PT KAM secara terenkripsi via SSH menggunakan *GitHub Encrypted Secrets*.
   - Mengeksekusi pembaruan kontainer tanpa *downtime* (*zero-downtime rolling update*):
     ```bash
     docker compose pull app
     docker compose up -d --no-deps app
     ```
5. **Stage 5: Pemeriksaan Kesehatan Pasca-Rilis (*Post-Deployment Health Check*)**:
   - Melakukan *smoke test* otomatis ke endpoint `GET /api/v1/health`.
   - Jika endpoint merespons status `200 OK`, deployment dinyatakan berhasil. Jika terjadi kegagalan atau timeout dalam 30 detik, sistem otomatis melakukan *rollback* ke kontainer versi sebelumnya.

---

## 7. Topologi Jaringan & Spesifikasi Server (*Infrastructure Topology*)

```mermaid
graph LR
    subgraph Internet Public
        UserBrowser[Web Browser Pengguna]
    end

    subgraph Perimeter Keamanan (DMZ)
        Firewall[Web Application Firewall - UFW]
        Proxy[Nginx Proxy Server :443 HTTPS TLS 1.3]
    end

    subgraph Jaringan Privat Internal Docker
        AppServer[Express.js App Server :3000]
        DBServer[(Master MySQL Server :3306)]
        StorageNode[(Docker Volume Storage /app/uploads/)]
    end

    UserBrowser -->|HTTPS TLS 1.3| Firewall
    Firewall --> Proxy
    Proxy -->|Reverse Proxy HTTP Internal| AppServer
    AppServer -->|TCP Connection Pool| DBServer
    AppServer -->|Local File IO Read/Write| StorageNode
```

### 7.1 Spesifikasi Server yang Direkomendasikan
* **Processor (CPU)**: 4 vCPU (2.4 GHz atau lebih tinggi).
* **Memory (RAM)**: 8 GB DDR4.
* **Storage**: 100 GB SSD NVMe (dengan konfigurasi RAID 1 / Automated Daily Snapshot).
* **Operating System**: Ubuntu Server 22.04 LTS (Jammy Jellyfish).
* **Network**: 100 Mbps Dedicated Bandwidth.
* **Backup**: Backup database MySQL otomatis harian (`mysqldump`) terjadwal via Cron Job pukul 01.00 WIB.

## 6. Arsitektur Komponen Antarmuka Klien (Component-Based View Architecture)

Mulai versi 2.3.0, lapisan presentasi antarmuka klien mengadopsi prinsip dekomposisi modular berstandar industri:

```
kam-recruit/public/
├── components/                  # Modul Tampilan HTML Mandiri (Passive View)
│   ├── header.html              # Top bar, logo PT KAM, menu pop-up profil/keluar
│   ├── login-overlay.html       # Halaman autentikasi pengguna berbasis JWT
│   ├── sidebar.html             # Menu navigasi desktop berbasis peran RBAC
│   ├── tab-dashboard.html       # Dashboard utama, 4 KPI, grafik bulanan, tabel lowongan
│   ├── tab-pelamar.html         # Toolbar pencarian & Master Data Pelamar Glints
│   ├── tab-interview.html       # Pelacakan jadwal 8 slot/hari & gateway WhatsApp
│   ├── tab-rekapitulasi.html    # Rekapitulasi Tahap I & Tahap II + ekspor Excel
│   ├── tab-penyerahan.html      # Master Mitra (CRUD lowongan & Ekspor Excel per mitra)
│   ├── tab-pengguna.html        # Manajemen Akun Pengguna (khusus peran Pimpinan)
│   ├── modals.html              # Dialog modal (Dossier, Scoring, Import, Lowongan, Jadwal, User, Konfirmasi)
│   ├── toast.html               # Notifikasi interaktif
│   └── mobile-nav.html          # Floating bottom dock bar khusus ponsel
├── js/                          # Modul Logika JavaScript Terisolasi (Presenters)
│   ├── app.js                   # State terpusat, interceptor fetch JWT, tab routing, helpers
│   ├── dashboard.js             # Metrik KPI real-time & grafik batang bulanan
│   ├── pelamar.js               # Filter dinamis, pencarian, bulk sortir
│   ├── interview.js             # Jadwal serentak 8 slot, status wawancara, WA templates
│   ├── rekapitulasi.js          # Switcher fase seleksi Tahap I & II untuk HRD & Pimpinan
│   ├── penyerahan.js            # Master Mitra CRUD & aksi ekspor Excel per mitra/posisi
│   ├── pengguna.js              # Manajemen pengguna & RBAC tab-pengguna
│   └── modals.js                # Penilaian HRD, dossier view, multi-file CSV import
├── index.template.html          # Shell layout induk bersih
└── index.html                   # Berkas hasil kompilasi assembly otomatis
```

## 7. Arsitektur Pola MVC Murni, Lapisan Model, & Aturan `pstack` (*Pure MVC & Engineering Rules*)

Arsitektur backend Express menerapkan pola **Model-View-Controller (MVC) Murni** dengan pemisahan tanggung jawab (*Separation of Concerns*), didukung aturan rekayasa kode di [`.agents/rules/pstack.md`](file:///d:/A11.2025.16609/SEMESTER%203/KERJA%20PRAKTEK/kam-recruit/.agents/rules/pstack.md) dan [`agents.md`](file:///d:/A11.2025.16609/SEMESTER%203/KERJA%20PRAKTEK/kam-recruit/agents.md):

```
kam-recruit/src/
├── models/                      # Lapisan Model Data Access (M)
│   ├── Candidate.js             # Kueri tabel candidates, pengalaman, sertifikat, & rekap
│   ├── Vacancy.js               # Kueri tabel job_vacancies & kuota mitra
│   ├── Assessment.js            # Kueri keputusan wawancara HRD (interview_assessments)
│   ├── AuditLog.js              # Kueri pencatatan jejak audit (audit_logs)
│   ├── User.js                  # Kueri manajemen akun pengguna & peran RBAC
│   └── index.js                 # Unified model exports
├── controllers/                 # Lapisan Controller Alur HTTP (C)
│   ├── authController.js        # Autentikasi login, logout, dan sesi aktif
│   ├── userController.js        # Orkestrasi CRUD pengguna (khusus Pimpinan)
│   ├── applicantController.js   # Orkestrasi impor multi-CSV & detail pelamar
│   ├── vacancyController.js     # Orkestrasi permintaan mitra & kuota
│   ├── interviewController.js   # Orkestrasi keputusan wawancara HRD
│   ├── recapController.js       # Orkestrasi rekapitulasi & ekspor Excel (.xlsx)
│   ├── dashboardController.js   # Orkestrasi agregasi metrik KPI & grafik bulanan
│   └── communicationController.js # Orkestrasi gateway WhatsApp & jadwal serentak
└── routes/                      # Lapisan Perutean REST API terproteksi RBAC
```

### Karakteristik Pemisahan MVC:
1. **Model (M)**: Bertanggung jawab 100% atas interaksi basis data MySQL (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). Kueri terisolasi dalam *Class Methods* yang bersih, mendukung transaksi ACID, dan mudah digunakan kembali (*reusable*).
2. **Controller (C)**: Bertanggung jawab menerima request HTTP (`req`), memvalidasi input, mendelegasikan tugas ke Model/Service terkait, dan mengembalikan response JSON standar (`res.json()`). Tidak ada lagi string kueri SQL mentah di dalam Controller.
3. **View (V)**: Menggunakan pola *Passive View* dan *Dummy Component* pada direktori `public/components/` dan `public/js/`.

## 8. Arsitektur Perutean Khusus & Sinkronisasi Keadaan (*Dedicated Routing & State Architecture*)

Untuk menghadirkan pengalaman pengguna enterprise yang profesional (*native-like experience*) tanpa mengorbankan performa *Single Page Application*, sistem mengombinasikan *Server-Side Entry Point Routing* dan *Client-Side HTML5 History Router*:

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as HRD Recruiter (Browser)
    participant ClientRouter as Client Router (app.js)
    participant Express as Express.js Server (src/app.js)
    participant VacancyCtrl as Vacancy Controller
    participant MySQL as MySQL Database (kam_recruit_db)

    Note over Recruiter,Express: 1. Akses Langsung URL Khusus (Direct Deep-Link)
    Recruiter->>Express: GET http://localhost:3000/mitra
    Express-->>Recruiter: 200 OK (Kompilasi index.html via viewAssembler)
    ClientRouter->>ClientRouter: Baca window.location.pathname ('/mitra')
    ClientRouter->>ClientRouter: switchTab('penyerahan', false)

    Note over Recruiter,MySQL: 2. Sinkronisasi Data Master Mitra & Kandidat
    ClientRouter->>Express: GET /api/v1/vacancies
    Express->>VacancyCtrl: getAllVacancies()
    VacancyCtrl->>MySQL: SELECT v.*, COUNT(c.id), SUM(status_hrd) FROM job_vacancies GROUP BY v.id
    MySQL-->>VacancyCtrl: Recordset Lowongan & Metrik Terisi
    VacancyCtrl-->>ClientRouter: 200 OK { success: true, data: [...] }
    ClientRouter->>ClientRouter: renderMitraVacanciesTable()

    Note over Recruiter,Express: 3. Navigasi Antar Tab (In-App Tab Switching)
    Recruiter->>ClientRouter: Klik Menu "Data Pelamar"
    ClientRouter->>ClientRouter: switchTab('pelamar', true)
    ClientRouter->>Recruiter: history.pushState({}, '', '/pelamar') (Tanpa reload peramban)
```

### 8.1 Karakteristik Utama Arsitektur Perutean:
1. **Dukungan Tautan Langsung (*Deep Linking*)**: Pengguna dapat membagikan atau memuat ulang (*refresh*) URL spesifik seperti `/pelamar`, `/interview`, atau `/mitra` tanpa dialihkan kembali ke halaman awal dashboard.
2. **Dukungan Tombol Peramban (*Browser History Compatibility*)**: Integrasi event listener `window.addEventListener('popstate')` mendeteksi klik tombol *Back* dan *Forward* pada peramban web untuk beralih antar-tab antarmuka secara instan.
3. **Penataan Halaman Master Mitra**:
   - Memindahkan data kuota lowongan keluar dari sidebar agar bilah navigasi berfokus pada menu rute berbasis peran (`Staf HRD` vs `Pimpinan`).
   - Memfokuskan `tab-penyerahan.html` (`/mitra`) pada pengelolaan **Permintaan Mitra Aktif (CRUD)** beserta tombol **Ekspor Excel** langsung di tiap baris lowongan untuk mengunduh kandidat `Lolos Seleksi HRD` per posisi & mitra.
4. **Agregasi Statistik Rekrutmen Real-time Murni**:
   - Menghapus ketergantungan pada tabel seed fiktif. Seluruh grafik tren bulanan Jan–Des dan rasio kelulusan dihitung secara matematis menggunakan fungsi agregasi SQL (`COUNT(*)`, `SUM(CASE WHEN status_hrd = 'Lolos Seleksi HRD' THEN 1 ELSE 0 END)`) langsung dari tabel fakta riil `candidates`.
