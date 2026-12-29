# API ROUTING & ENDPOINT SPECIFICATION
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Protokol | Format Data | Arsitek API |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **API-KAM-07** | **2.0.0** | Final Disetujui | HTTPS / RESTful | JSON (application/json) | Tim Pengembang Kerja Praktek |

---

## 1. Konvensi Dasar & Standar Arsitektur API

### 1.1 Base URL
* Lingkungan Produksi: `https://recruit.kinarya.co.id/api/v1`
* Lingkungan Pengembangan: `http://localhost:3000/api/v1`

### 1.2 Skema Otentikasi
Seluruh pemanggilan *endpoint* privat (selain login) wajib menyertakan token otentikasi pada *HTTP Request Header*:
```http
Authorization: Bearer <jwt_access_token>
Accept: application/json
Content-Type: application/json
```

### 1.3 Format Respons Baku (*Standard Envelope Format*)
#### Respons Berhasil (*Success Response* - HTTP 200/201):
```json
{
  "success": true,
  "message": "Data kandidat berhasil diperbarui",
  "data": { ... },
  "meta": {
    "timestamp": "2026-10-30T10:45:00Z",
    "version": "v1.0"
  }
}
```

#### Respons Gagal (*Error Response* - HTTP 400/401/404/422/500):
```json
{
  "success": false,
  "error_code": "VALIDATION_FAILED",
  "message": "Parameter batas usia kandidat melebihi ketentuan kriteria mitra",
  "errors": [
    {
      "field": "age",
      "message": "Usia kandidat (29) melebihi batas maksimal kriteria (27) untuk posisi Customer Service"
    }
  ]
}
```

---

## 2. Katalog Rute API Lengkap (*API Route Directory*)

```mermaid
graph LR
    subgraph Auth & Users
        R1["POST /api/v1/auth/login"]
        R2["GET /api/v1/auth/me"]
        R3["POST /api/v1/auth/logout"]
        R4["CRUD /api/v1/users (Pimpinan)"]
    end
    subgraph Dashboard & Vacancies
        R5["GET /api/v1/dashboard/metrics"]
        R6["GET /api/v1/dashboard/monthly-stats"]
        R7["CRUD /api/v1/vacancies"]
    end
    subgraph Applicants (Staf HRD)
        R8["GET /api/v1/applicants"]
        R9["POST /api/v1/applicants/import (files[] / file)"]
        R10["GET /api/v1/applicants/:id"]
        R11["POST /api/v1/applicants/bulk-sortir"]
    end
    subgraph Interview & Recap
        R12["PUT /api/v1/candidates/bulk/interview-schedule"]
        R13["GET /api/v1/candidates/:id/wa-link"]
        R14["PUT /api/v1/candidates/:id/interview-status"]
        R15["PUT /api/v1/candidates/:id/hrd-assessment"]
        R16["GET /api/v1/recapitulation/stage1 & stage2"]
        R17["GET /api/v1/recapitulation/export-excel (?vacancy_id=...)"]
    end
```

---

## 3. Rincian Spesifikasi Endpoint (*Endpoint Details*)

### 3.1 Modul Otentikasi & Manajemen Pengguna
#### 1. `POST /api/v1/auth/login`
* **Deskripsi**: Masuk ke dalam sistem operasional KAM Recruit dengan `username` dan `password`. Mengeluarkan token JWT serta `HttpOnly` cookie `kam_token`.
* **Request Body**:
```json
{
  "username": "hrd_kam",
  "password": "PasswordAman123!"
}
```
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "token": "eyJhbGciOiJIUzI1NiIsIn...",
  "user": {
    "id": 1,
    "username": "hrd_kam",
    "full_name": "Retno Dwi Kurniati",
    "role": "Staf HRD",
    "position_title": "Staff HR & GA"
  }
}
```

#### 1b. `GET /api/v1/auth/me` & `POST /api/v1/auth/logout`
* `GET /api/v1/auth/me`: Memvalidasi sesi JWT aktif dan mengembalikan profil pengguna terotentikasi.
* `POST /api/v1/auth/logout`: Menghapus cookie autentikasi sesi `kam_token`.

#### 1c. Modul Manajemen Pengguna (`/api/v1/users` — Khusus Peran `Pimpinan`)
* `GET /api/v1/users`: Daftar akun sistem terproteksi RBAC (`requireRole('Pimpinan')`).
* `POST /api/v1/users`: Tambah akun `Staf HRD` atau `Pimpinan`.
* `PUT /api/v1/users/:id`: Ubah data profil/peran pengguna.
* `DELETE /api/v1/users/:id`: Hapus akun pengguna.

---

### 3.2 Modul Dashboard & Metrik KPI
#### 2. `GET /dashboard/metrics`
* **Deskripsi**: Mengambil data ringkasan funnel rekrutmen untuk kartu KPI atas.
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "data": {
    "total_glints_applicants": 128,
    "today_new_applicants": 12,
    "stage_1_passed_count": 50,
    "stage_1_ratio": 39.06,
    "interview_confirmed_count": 20,
    "interview_no_show_count": 30,
    "response_rate": 40.0,
    "stage_2_passed_count": 16,
    "ready_to_partner_count": 16
  }
}
```

---

### 3.3 Modul Pengelolaan Master Data Pelamar Glints (`Staf HRD`)
#### 3a. `POST /api/v1/applicants/import`
* **Deskripsi**: Mengunggah dan **menyatukan** 1 atau banyak berkas CSV/Excel Glints yang terpisah per posisi (`multipart/form-data`, field `files` hingga 20 berkas atau `file`) ke dalam satu master data terpusat dengan status awal **`Belum Disortir`** agar seluruh pelamar ditinjau HRD tanpa terlewat.
* **Form Fields**:
  - `files` (file[], wajib jika tidak memakai `file`): Hingga 20 berkas `.csv`/`.xlsx` sekaligus (misal 8 berkas pada `sample_data/glints_per_posisi/`).
  - `vacancy_id` (string/int, opsional, default `'AUTO'`): `'AUTO'` mencocokkan kolom `Job Title` setiap kandidat ke `job_vacancies.position_title`; ID numerik memaksa penempatan ke 1 lowongan spesifik.
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "message": "Berhasil menyatukan 80 pelamar dari 8 berkas Glints ke master data (status: Belum Disortir untuk ditinjau HRD).",
  "count": 80,
  "totalFiles": 8,
  "positions": ["Administrasi Support", "Technical Support", "Sales Marketing", "Team Leader Sales", "Customer Engineer", "Operator Mekanik", "Security Pria", "Security Wanita"]
}
```

#### 3b. `GET /api/v1/applicants` (sebelumnya `GET /candidates`)
* **Deskripsi**: Menampilkan daftar pelamar terpadu lintas posisi dengan parameter filter dinamis.
* **Query Parameters**:
  - `search` (string, opsional): Cari berdasarkan nama atau email.
  - `posisi` (string, opsional): Filter posisi (e.g., `Administrasi Support`, `Technical Support`, `Security Pria`, `Security Wanita`).
  - `mitra` (string, opsional): Filter mitra rekanan (e.g., `PT Telkom Akses`).
  - `status_sortir` (string, opsional): `Belum Disortir`, `Lolos Sortir`, `Tidak Memenuhi`.
  - `page` (int, default 1), `limit` (int, default 10).
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nama": "Budi Pratama",
      "email": "budi.pratama@gmail.com",
      "phone": "+62 812-9843-1120",
      "posisi": "Customer Service Rep",
      "mitra": "PT Telkom Akses",
      "pendidikan": "S1",
      "kampus": "Undip (IPK 3.52)",
      "usia": 23,
      "domisili": "Semarang",
      "tgl_daftar": "28 Okt 2026",
      "status_sortir": "Lolos Sortir",
      "status_interview": "Bersedia",
      "status_hrd": "Lolos Seleksi HRD",
      "top_experience": "Customer Service Specialist (2 Thn)",
      "total_certificates": 3
    }
  ],
  "meta": {
    "current_page": 1,
    "total_records": 128,
    "total_pages": 13
  }
}
```

#### 4. `GET /candidates/:id`
* **Deskripsi**: Mengambil data dossier lengkap pelamar (termasuk riwayat pengalaman dan sertifikat) untuk ditampilkan pada modal CV.
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "glints_id": "GLINTS-ID-10001",
    "nama": "Budi Pratama",
    "kontak": {
      "phone": "+62 812-9843-1120",
      "email": "budi.pratama@gmail.com",
      "domisili": "Semarang",
      "usia": 23
    },
    "pendidikan": {
      "jenjang": "S1",
      "institusi": "Universitas Diponegoro",
      "ipk": 3.52
    },
    "ringkasan": "Profesional customer service berdedikasi dengan rekam jejak 2 tahun...",
    "pengalaman": [
      {
        "posisi": "Customer Service Specialist",
        "perusahaan": "PT Solusi Transaksi Digital",
        "periode": "2024 - 2026 (2 Thn)",
        "lokasi": "Semarang",
        "tugas": [
          "Menangani rata-rata 75+ interaksi pelanggan per hari.",
          "Mencapai First Contact Resolution (FCR) 92% dan CSAT 94.5%."
        ]
      }
    ],
    "sertifikat": [
      {
        "nama": "Sertifikasi Profesi Customer Care Officer (CCO)",
        "penerbit": "Badan Nasional Sertifikasi Profesi (BNSP)",
        "tahun": 2025,
        "no_reg": "BNSP-CCO-5891-2025",
        "status": "Terverifikasi Glints"
      }
    ],
    "keahlian": ["Omnichannel Support", "Zendesk CRM", "Service Excellence"],
    "status": {
      "sortir": "Lolos Sortir",
      "interview": "Bersedia",
      "
      "hrd": "Lolos Seleksi HRD"
    }
  }
}
```

---

### 3.4 Modul Komunikasi WhatsApp & Konfirmasi (`Staf HRD`)
#### 5. `PUT /api/v1/candidates/:id/interview-status` & `GET /api/v1/candidates/:id/wa-link`
* **Deskripsi**: Memperbarui respon kehadiran kandidat (`Belum Dihubungi`, `Bersedia`, `Menolak`, `Tidak Merespons`, `Tidak Diproses`) dan jadwal wawancara, atau menghasilkan URL WhatsApp formal non-emoji.

#### 5b. `PUT /api/v1/candidates/bulk/interview-schedule`
* **Deskripsi**: Memperbarui jadwal wawancara secara serentak untuk banyak kandidat sekaligus. Mendukung payload `schedules: [{ id, interviewSchedule, statusInterview }]` untuk pembagian 8 slot harian otomatis (`09.00–10.30 WIB` dan `14.00–15.30 WIB`) maupun `interviewSchedule` tunggal.

---

### 3.5 Modul Penilaian Wawancara HRD & Rekapitulasi
#### 6. `PUT /api/v1/candidates/:id/hrd-assessment` (`Staf HRD`)
* **Deskripsi**: Menyimpan keputusan hasil wawancara HRD via dropdown (`Lolos Seleksi HRD` atau `Tidak Lolos`), menolak `numericScore` sesuai ADR-007, serta mencatat riwayat ke `interview_assessments` dan `audit_logs`.

---

### 3.6 Modul Rekapitulasi Dua Tahap & Ekspor Excel (`requireAuth`: `Staf HRD` & `Pimpinan`)
#### 7. `GET /api/v1/recapitulation/stage1` & `GET /api/v1/recapitulation/stage2`
* **Deskripsi**: Mengambil rekapitulasi kandidat Tahap I (`Lolos Sortir`) dan Tahap II (`Lolos Seleksi HRD`) dari tabel `candidates` secara konsisten untuk `Staf HRD` dan `Pimpinan`.

#### 8. `GET /api/v1/recapitulation/export-excel`
* **Deskripsi**: Mengekspor rekapitulasi format `.xlsx` via `ExcelJS`:
  - **Dengan `?vacancy_id=<id>`**: Mengunduh daftar kandidat berstatus `Lolos Seleksi HRD` khusus untuk posisi dan perusahaan mitra terkait (`Rekap_Lolos_<Mitra>_<Posisi>_<Tanggal>.xlsx`).
  - **Tanpa `vacancy_id`**: Mengunduh buku kerja dua lembar (*Rekap Tahap I* & *Rekap Tahap II*, `Rekapitulasi_Seleksi_PT_KAM_2026.xlsx`).


---

## 4. Spesifikasi Perutean Antarmuka Klien (*Dedicated Frontend Page Routes*)

Sistem mengadopsi pola *Hybrid Single Page Application Routing* yang memadukan server-side entry routing Express.js (`src/app.js`) dan HTML5 History API (`pushState` dan `popstate`). Setiap modul antarmuka dapat diakses langsung melalui URL unik:

| Rute URL Peramban | Target Tab Antarmuka | Metode HTTP | Akses Peran | Deskripsi Fungsional |
| :--- | :--- | :---: | :--- | :--- |
| `/` atau `/dashboard` | `tab-dashboard` | `GET` | Semua | Dashboard analitik KPI & grafik rekrutmen bulanan Jan–Des |
| `/pelamar` | `tab-pelamar` | `GET` | `Staf HRD` | Master Data Pelamar Glints & penyortiran administratif |
| `/interview` / `/jadwal` | `tab-interview` | `GET` | `Staf HRD` | Penjadwalan serentak 8 slot/hari & gateway WhatsApp |
| `/rekapitulasi` | `tab-rekapitulasi` | `GET` | Semua | Rekapitulasi evaluasi seleksi terpadu (Tahap I & Tahap II) |
| `/mitra` / `/penyerahan` | `tab-penyerahan` | `GET` | `Staf HRD` | Master Mitra CRUD & Ekspor Excel per mitra/posisi |
| `/pengguna` | `tab-pengguna` | `GET` | `Pimpinan` | Manajemen akun pengguna & kontrol peran RBAC |

---

## 5. Rincian Endpoint Modul Master Permintaan Mitra (Job Vacancies CRUD)

Modul ini mengelola data master permintaan kebutuhan tenaga kerja dari perusahaan mitra rekanan (*outsource clients*). Seluruh data tersimpan pada tabel MySQL `job_vacancies` dan terhubung langsung ke analitik pemenuhan kuota penempatan.

### 5.1 `GET /api/v1/vacancies`
* **Deskripsi**: Mengambil seluruh daftar permintaan lowongan mitra aktif beserta jumlah pelamar terdaftar dan jumlah kandidat yang telah lolos seleksi HRD.
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": 1,
      "partner_name": "PT Telkom Akses",
      "position_title": "Customer Service Rep",
      "quota": 15,
      "min_education": "D3",
      "max_age": 27,
      "target_city": "Semarang",
      "status": "Dibuka",
      "total_applicants": 8,
      "passed_sortir": 8,
      "passed_hrd": 8
    }
  ]
}
```

### 5.2 `GET /api/v1/vacancies/:id`
* **Deskripsi**: Mengambil rincian data satu permintaan lowongan berdasarkan ID unik.
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "position_title": "Customer Service Rep",
    "partner_name": "PT Telkom Akses",
    "target_city": "Semarang",
    "quota": 15,
    "min_education": "D3",
    "max_age": 27,
    "status": "Dibuka",
    "total_applicants": 8,
    "passed_hrd": 8
  }
}
```

### 5.3 `POST /api/v1/vacancies`
* **Deskripsi**: Menambahkan permintaan lowongan mitra baru ke dalam sistem.
* **Request Body**:
```json
{
  "position_title": "Teknisi Fiber Optic",
  "partner_name": "PT Indonusa Telemedia",
  "target_city": "Semarang",
  "max_age": 30,
  "min_education": "SMA/SMK",
  "quota": 20,
  "status": "Dibuka"
}
```
* **Response (HTTP 201)**:
```json
{
  "success": true,
  "message": "Permintaan mitra baru berhasil ditambahkan.",
  "data": {
    "id": 4,
    "position_title": "Teknisi Fiber Optic",
    "partner_name": "PT Indonusa Telemedia",
    "target_city": "Semarang",
    "max_age": 30,
    "min_education": "SMA/SMK",
    "quota": 20,
    "status": "Dibuka"
  }
}
```

### 5.4 `PUT /api/v1/vacancies/:id`
* **Deskripsi**: Memperbarui informasi permintaan lowongan mitra yang telah ada.
* **Request Body**:
```json
{
  "position_title": "Teknisi Fiber Optic Senior",
  "partner_name": "PT Indonusa Telemedia",
  "target_city": "Semarang & Kudus",
  "quota": 25,
  "status": "Dibuka"
}
```
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "message": "Data permintaan mitra berhasil diperbarui.",
  "data": { ... }
}
```

### 5.5 `PATCH /api/v1/vacancies/:id/status`
* **Deskripsi**: Mengubah status aktif lowongan secara cepat (`Dibuka`, `Ditutup`, atau `Arsip`).
* **Request Body**:
```json
{
  "status": "Ditutup"
}
```
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "message": "Status lowongan berhasil diubah menjadi "Ditutup".",
  "data": { "id": 4, "status": "Ditutup" }
}
```

### 5.6 `DELETE /api/v1/vacancies/:id`
* **Deskripsi**: Menghapus data lowongan mitra. Jika lowongan memiliki kandidat terdaftar, sistem akan memberikan respon peringatan proteksi integritas data kecuali parameter `?force=true` disertakan.
* **Query Parameter**: `force=true` (opsional, untuk konfirmasi pembersihan relasi kandidat terkait).
* **Response (HTTP 200)**:
```json
{
  "success": true,
  "message": "Permintaan lowongan "Teknisi Fiber Optic" (PT Indonusa Telemedia) berhasil dihapus."
}
```

---

## 6. Siklus Hidup Permintaan REST API & Pola MVC (Request Lifecycle Architecture)

Sejak pembaruan arsitektur MVC Murni (v2.11.0), seluruh permintaan HTTP melalui siklus pemrosesan berlapis yang bersih tanpa pencampuran SQL di dalam router maupun controller:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Peramban Klien (Frontend / Postman)
    participant Route as Express Router (src/routes/)
    participant Ctrl as Controller Layer (src/controllers/)
    participant Model as Model Layer (src/models/)
    participant DB as MySQL Database (InnoDB)

    Client->>Route: HTTP Request (GET /api/v1/applicants?status_sortir=Lolos+Sortir)
    Route->>Ctrl: getApplicants(req, res)
    Note over Ctrl: Validasi & Ekstraksi Parameter HTTP
    Ctrl->>Model: Candidate.findAll({ status_sortir: 'Lolos Sortir' })
    Note over Model: Konstruksi Kueri SQL Terparameter
    Model->>DB: SELECT c.*, v.position_title FROM candidates c JOIN job_vacancies v ...
    DB-->>Model: Recordset Array Pelamar
    Note over Model: Eager Loading Riwayat Pengalaman & Sertifikasi
    Model-->>Ctrl: Entity Objects Array
    Ctrl-->>Client: HTTP 200 OK { success: true, count: N, data: [...] }
```
