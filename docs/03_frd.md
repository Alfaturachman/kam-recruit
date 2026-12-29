# FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Tanggal Terbit | Klasifikasi | Penyusun |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FRD-KAM-03** | **1.0.0** | Final Disetujui | 30 Oktober 2026 | Dokumen Teknis Rekayasa Perangkat Lunak | Tim Pengembang Kerja Praktek |

---

## 1. Pendahuluan

Dokumen Kebutuhan Fungsional (*Functional Requirements Document* - FRD) ini mendefinisikan secara spesifik setiap input, pemrosesan logika bisnis, validasi, dan output yang harus dieksekusi oleh sistem **KAM Recruit**. FRD ini menjadi acuan utama perancangan teknis arsitektur, basis data, *endpoint API*, serta pengujian perangkat lunak.

---

## 2. Aktor Sistem & Matriks Hak Akses

```mermaid
graph TD
    subgraph Aktor Internal
        Recruiter["HRD Recruiter Staff"]
        Manager["HRD Manager / Administrator"]
        Direktur["Pimpinan / Direktur PT KAM"]
    end

    subgraph Aktor Eksternal
        Glints["Portal Glints (Data Source)"]
        Pelamar["Pelamar Kerja"]
        Mitra["Pihak Ketiga (Mitra Korporat)"]
    end

    Glints -->|Unggah Berkas CSV| HRD["Staf HRD (Retno Dwi Kurniati)"]
    Pelamar -->|Konfirmasi Kehadiran WA| HRD
    HRD -->|Seleksi, Jadwal, Evaluasi & Ekspor Excel| Sistem
    Pimpinan["Pimpinan (Iing Ariesta Sari)"] -->|Monitoring & Manajemen Pengguna| Sistem
    HRD -->|Kirim Rekapitulasi Excel (.xlsx)| Mitra
```

| Kode Aktor | Nama Aktor | Definisi Peran & Hak Akses Fungsional |
| :--- | :--- | :--- |
| **ACT-01** | **Staf HRD** (`hrd_kam`) | Mengimpor & menyatukan berkas CSV Glints, meninjau & menyortir pelamar secara manual, mengatur jadwal serentak (8 slot/hari), mengirim template WA, menginput keputusan wawancara HRD, mengelola CRUD Master Mitra, dan mengekspor rekapitulasi Excel (`.xlsx`). Tidak memiliki akses Manajemen Pengguna. |
| **ACT-02** | **Pimpinan** (`pimpinan_kam`) | Akses baca (*read-only*) terhadap Dashboard analitik dan Rekapitulasi Dua Tahap, serta hak akses penuh mengelola akun pengguna sistem (`/pengguna` / `/api/v1/users`). |
| **ACT-03** | **Pihak Ketiga (Mitra User)** | Menerima berkas rekapitulasi Excel (`.xlsx`) kandidat terpilih (`Lolos Seleksi HRD`) beserta CV terkait yang dikirim manual oleh HRD. |

---

## 3. Rincian Kebutuhan Fungsional (*Specific Functional Requirements*)

### 3.1 Modul 1: Manajemen Repositori & Impor Pelamar Glints
#### SKF-01: Impor & Penyatuan Multi-File CSV Pelamar Glints
* **Deskripsi**: Sistem mampu mengimpor, menggabungkan, dan memetakan data pelamar dari 1 atau beberapa berkas ekspor Glints yang terpisah per posisi ke dalam satu basis data terpusat KAM Recruit.
* **Input**: Satu atau banyak file CSV/Excel ekspor Glints sekaligus (misal 8 file pada `sample_data/glints_per_posisi/` atau file gabungan `glints_all_posisi.csv` dengan kolom `Job Title`, `Application Date`, `First Name`, `Last Name`, `Email`, `Phone`, `Age`, `Gender`, `City`, `Education Level`, `School`, `Last Position`, `Company`, dan `Skills`).
* **Proses**: Sistem mendeteksi struktur header otomatis (18 kolom ekspor Glints termasuk `Responsibilities` maupun kompatibilitas 28 kolom legacy), mencocokkan kolom `Job Title` ke lowongan terkait di tabel `job_vacancies` (`AUTO`), serta melakukan upsert idempoten berbasis `glints_applicant_id` (`ON DUPLICATE KEY UPDATE`). Seluruh pelamar masuk dengan status awal **`Belum Disortir`** agar tidak ada kandidat yang terlewat penyaringan otomatis.
* **Output**: Seluruh pelamar dari berkas terpisah tersatu pada tabel Master Data Pelamar Terpusat berstatus `Belum Disortir`.
* **Aturan Bisnis (BR-01)**: Jika kandidat dengan `glints_applicant_id` (turunan kombinasi posisi dan email) diunggah ulang, data dan `vacancy_id` diperbarui tanpa menggandakan baris di basis data.

#### SKF-02: Penyaringan & Sortir Administratif oleh HRD
* **Deskripsi**: Sistem menyediakan kontrol pencarian, filter posisi, filter pendidikan, filter status sortir, serta konfirmasi lulus/batal sortir oleh HRD.
* **Input**: Kata kunci pencarian, filter dropdown posisi/status/pendidikan, dan klik aksi `Loloskan` / `Batalkan` / seleksi massal.
* **Proses**: HRD meninjau pelamar lalu menetapkan status `Lolos Sortir` (atau mengembalikan ke `Belum Disortir` yang turut me-reset jadwal & status wawancara).
* **Output**: Kandidat berstatus `Lolos Sortir` masuk ke antrean Jadwal & Follow-up Wawancara.

---

### 3.2 Modul 2: Pelacakan Komunikasi WhatsApp & Konfirmasi Wawancara
#### SKF-03: Pembuat Template Pesan Resmi WhatsApp (Tanpa Emoji)
* **Deskripsi**: Sistem mengenerate tautan pesan konfirmasi wawancara resmi (*API WhatsApp*) dengan format bahasa Indonesia baku tanpa penggunaan emoji (*corporate standard*).
* **Input**: ID Pelamar, Posisi, Hari/Tanggal Wawancara, Waktu, Lokasi Kantor PT KAM / Tautan Wawancara.
* **Proses**: Sistem menggabungkan variabel data ke dalam template resmi PT KAM yang terstandarisasi.
* **Output**: Pesan terformat siap kirim yang membuka WhatsApp Web / WhatsApp Desktop recruiter.
* **Aturan Bisnis (BR-02)**: Dilarang menyertakan karakter emoji non-standar untuk menjaga citra profesional korporat alihdaya.

#### SKF-04: Pencatatan Respons Kehadiran Pelamar (*Drop Rate Tracker*)
* **Deskripsi**: Recruiter dapat memperbarui status respon kandidat terhadap undangan wawancara menjadi salah satu dari 3 kondisi.
* **Input**: Pilihan status (`Bersedia Hadir`, `Menolak / Batal`, `Tidak Merespons`).
* **Proses**: Sistem mengunci status kandidat dan mencatat waktu pembaruan (*timestamp*).
* **Output**: Metrik analitik pada KPI Card (*e.g., 20 Bersedia vs 30 Drop/No-Show*) ter-update secara otomatis.
* **Aturan Bisnis (BR-03)**: Pelamar dengan status `Tidak Merespons` setelah 3x upaya follow-up (minimal jeda 1x24 jam) otomatis dialihkan ke status `Arsip Drop`.

---

### 3.3 Modul 3: Penilaian Wawancara HRD & Rekapitulasi Bertahap
#### SKF-05: Formulir Digital Keputusan Wawancara HRD
* **Deskripsi**: Sistem menyediakan antarmuka form keputusan wawancara tatap muka/daring yang langsung memilih status kelulusan tanpa formula angka bobot.
* **Input**: Pilihan dropdown hasil wawancara (`Lolos Seleksi HRD` atau `Tidak Lolos`) serta Catatan Evaluator HRD Recruiter.
* **Proses**: Recruiter menetapkan langsung keputusan kualifikasi kandidat; sistem memperbarui status kandidat menjadi `Lolos Seleksi HRD` atau `Tidak Lolos` dan mencatatnya ke log audit.
* **Output**: Status kelulusan HRD dan catatan evaluasi tersimpan permanen pada profil master kandidat.

#### SKF-06: Manajemen Rekapitulasi Dua Tahap Terintegrasi
* **Deskripsi**: Sistem mengelola 2 tampilan fase seleksi terpisah tanpa memecah master file database:
  1. **Rekapitulasi Tahap I**: Pelamar yang memenuhi sortir kualifikasi administrasi.
  2. **Rekapitulasi Tahap II**: Pelamar yang telah menyelesaikan wawancara HRD dan memperoleh keputusan Lolos Seleksi HRD.
* **Proses**: Penggunaan *database views* atau status *flagging* (`stage_1_passed = true`, `stage_2_passed = true`) menjamin data kualifikasi awal tidak pernah tertimpa (*pencegahan penimpaan data*).
* **Output**: Tampilan tab Rekapitulasi Tahap I dan Tahap II yang selalu sinkron dan konsisten.

---

### 3.4 Modul 4: Pratinjau Dossier CV, Pengalaman, dan Sertifikasi
#### SKF-07: Pratinjau Lembar CV Dossier Eksekutif
* **Deskripsi**: Sistem menyajikan modal tampilan dokumen CV pelamar berstandar Apple HIG yang terstruktur lengkap.
* **Komponen yang Ditampilkan**:
  - Profil Pribadi, Kontak Terhubung, dan Nomor *Glints Applicant ID*.
  - Riwayat Pengalaman Kerja: Posisi, Nama Perusahaan, Durasi (Tahun/Bulan), Lokasi, dan Poin Tugas Tanggung Jawab.
  - Sertifikasi Resmi: Nama Lisensi, Lembaga Penerbit (BNSP, Kemnaker, ETS, dll.), Tahun Terbit, Nomor Registrasi Kredensial, dan Lencana `✓ Glints Verified`.
  - Tag Keahlian Teknis & Interpersonal.
  - Akses Dokumen PDF Asli Glints.

#### SKF-08: Salin Ringkasan Profil Dossier
* **Deskripsi**: Sistem menyediakan tombol salin ringkasan profil untuk memudahkan koordinasi internal HRD tanpa perlu menyalin data dari modal satu per satu.
* **Output**: Ringkasan teks profil terformat tersalin ke clipboard peramban.

---

### 3.5 Modul 5: Master Mitra & Ekspor Rekapitulasi Per Mitra
#### SKF-09: Manajemen Permintaan Mitra Aktif (CRUD Lowongan)
* **Deskripsi**: Sistem mengelola permintaan tenaga kerja mitra rekanan (`job_vacancies`), menampilkan target kuota, rasio pemenuhan berdasarkan kandidat berstatus `Lolos Seleksi HRD`, serta mendukung tambah, ubah, toggle status (`Dibuka`/`Ditutup`/`Arsip`), dan hapus lowongan.
* **Komponen**: 4 kartu mini KPI dan tabel Master Mitra dengan kolom Posisi & Penempatan, Perusahaan Mitra, Kualifikasi Minimum, Target Kuota, Status, serta Aksi.

#### SKF-10: Ekspor Rekapitulasi Excel (`.xlsx`) Per Mitra / Posisi
* **Deskripsi**: Sistem mengekspor daftar kandidat berstatus `Lolos Seleksi HRD` untuk satu lowongan mitra tertentu (`GET /api/v1/recapitulation/export-excel?vacancy_id=...`) atau rekap keseluruhan dua tahap menjadi berkas `.xlsx` terstruktur via `ExcelJS`.
* **Output**: File `Rekap_Lolos_[NamaMitra]_[Posisi]_[Tanggal].xlsx` (per mitra) atau `Rekapitulasi_Seleksi_PT_KAM_2026.xlsx` (gabungan dua tahap).

---

## 4. Mesin Status Pelamar (*Candidate State Machine*)

```mermaid
stateDiagram-v2
    [*] --> Belum_Disortir: Impor Multi-CSV Glints
    Belum_Disortir --> Lolos_Sortir_I: HRD Loloskan (SKF-02)
    Lolos_Sortir_I --> Belum_Disortir: HRD Batalkan Sortir
    
    Lolos_Sortir_I --> Undangan_Terkirim: Jadwal Serentak & WA (SKF-03)
    
    Undangan_Terkirim --> Bersedia_Wawancara: Konfirmasi Bersedia
    Undangan_Terkirim --> Tidak_Merespons: Tidak Merespons
    Undangan_Terkirim --> Menolak_Batal: Menolak / Mengundurkan Diri

    Bersedia_Wawancara --> Pelaksanaan_Wawancara: Hari Wawancara HRD
    Pelaksanaan_Wawancara --> Lolos_Seleksi_HRD_II: Keputusan Lolos Seleksi HRD
    Pelaksanaan_Wawancara --> Tidak_Lolos_HRD: Keputusan Tidak Lolos

    Lolos_Seleksi_HRD_II --> [*]: Ekspor Excel (.xlsx) Per Mitra (SKF-10)
```

---

## 5. Matriks Ketertelusuran Kebutuhan (*Traceability Matrix*)

| Kebutuhan Bisnis (BRD) | Kebutuhan Produk (PRD) | Kebutuhan Fungsional (FRD) | Modul Sistem |
| :--- | :--- | :--- | :--- |
| **BG-01** (Percepatan Screening) | **US-01** (Filter & Gabung CSV) | **SKF-01, SKF-02** | Master Data Pelamar |
| **BG-02** (Eliminasi Data Tertimpa) | **US-03** (1 Master File Terintegrasi) | **SKF-05, SKF-06** | Rekapitulasi Tahap I & II |
| **BG-03** (Transparansi Response Rate) | **US-02** (Tracking Respon WA) | **SKF-03, SKF-04** | Jadwal & Follow-up WA |
| **BG-04** (Percepatan Rekap Mitra) | **US-05** (Ekspor Excel Per Mitra) | **SKF-09, SKF-10** | Master Mitra |
| **BG-05** (Standarisasi Penilaian HRD) | **US-04** (Dossier CV & Profil) | **SKF-07, SKF-08** | Pratinjau Dossier CV |