# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Tanggal Terbit | Target Rilis | Product Manager / Lead |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PRD-KAM-02** | **1.0.0** | Final (Ready for Dev) | 30 Oktober 2026 | Q4 2026 | Tim Pengembang Kerja Praktik |

---

## 1. Visi Produk & Sasaran Pengguna

### 1.1 Visi Produk
Mewujudkan **KAM Recruit** sebagai sistem manajemen operasional rekrutmen tenaga kerja alihdaya (*Recruitment Management System*) yang ringkas, transparan, dan terpusat bagi PT Kinarya Alihdaya Mandiri; menjembatani ekspor CSV pelamar dari portal Glints menjadi data kandidat terseleksi serta rekapitulasi Excel (`.xlsx`) siap serah kepada korporasi mitra.

### 1.2 Persona Pengguna (*User Personas*)

#### Persona 1: Retno Dwi Kurniati - HRD PT KAM
* **Tanggung Jawab**: Menyaring puluhan berkas pelamar harian, menghubungi kandidat via WhatsApp, menjadwalkan wawancara, dan mencatat nilai interview.
* **Titik Sakit (*Pain Points*)**: Pusing membuka ratusan file PDF Glints satu demi satu, spreadsheet manual sering ter-overwrite atau lag saat dibuka bersama rekan kerja, kesulitan melacak kandidat yang tidak membalas pesan WA.
* **Kebutuhan**: Filter kualifikasi cepat (usia, domisili, pendidikan), template pesan WA instan, dan pratinjau CV terintegrasi dengan riwayat pengalaman dan sertifikat.

#### Persona 2: Iing Ariesta Sari - Pimpinan PT KAM
* **Tanggung Jawab**: Memastikan kuota pesanan tenaga kerja dari mitra terpenuhi tepat waktu sesuai *Service Level Agreement* (SLA).
* **Titik Sakit (*Pain Points*)**: Sulit memantau berapa pelamar yang benar-benar siap dikirim ke mitra karena status seleksi tersebar di catatan pribadi recruiter, tidak ada metrik rasio kehadiran (*response rate*).
* **Kebutuhan**: *Dashboard executive* dengan metrik *funnel* real-time (Total Masuk -> Lolos Sortir -> Konfirmasi Hadir -> Lolos HRD), serta sistem rekapitulasi 1 master database anti-rusak.

#### Persona 3: Doni Setiawan (38 Tahun) - Unit Manager / User di PT Telkom Akses (Mitra Rekanan)
* **Tanggung Jawab**: Menerima paket berkas kandidat dari PT KAM untuk ditempatkan pada berbagai posisi kebutuhan mitra, seperti *Administrasi Support*, *Technical Support*, *Sales Marketing*, *Customer Engineer*, hingga *Security*.
* **Titik Sakit (*Pain Points*)**: Format CV yang diterima sering tidak seragam, informasi pengalaman dan sertifikat kompetensi (BNSP/K3) tidak jelas tercantum.
* **Kebutuhan**: Berkas CV terstandarisasi, rapi, dan mencantumkan kredensial lisensi resmi yang siap ditindaklanjuti.

---

## 2. Alur Pengguna (*User Flow Diagrams*)

### 2.1 Alur Siklus Rekrutmen Lengkap (*End-to-End User Flow*)

```mermaid
sequenceDiagram
    autonumber
    actor Pelamar as Pelamar Glints
    actor HRD as HRD Recruiter PT KAM
    participant Sys as Sistem KAM Recruit
    actor Mitra as Pihak Ketiga (Mitra User)

    Pelamar->>Sys: 1. Berkas CSV pendaftaran diimpor dari Glints (Status: Belum Disortir)
    HRD->>Sys: 2. Tinjau Data Pelamar & Terapkan Filter Manual
    Sys-->>HRD: 3. Tampilkan kandidat lintas 8 posisi dalam 1 tabel terpusat
    HRD->>Sys: 4. Setujui Lolos Sortir (Rekapitulasi Tahap I)
    HRD->>Sys: 5. Atur Jadwal Serentak (8 slot/hari) & Kirim Undangan WA
    Pelamar-->>HRD: 6. Konfirmasi: Bersedia / Menolak / Tidak Merespons
    HRD->>Sys: 7. Catat Status Respon & Jadwal Wawancara
    HRD->>Sys: 8. Input Keputusan Wawancara HRD (Lolos Seleksi HRD / Tidak Lolos)
    Sys-->>HRD: 9. Simpan Keputusan & Catat Audit Trail (Tahap II)
    HRD->>Sys: 10. Buka Tab Master Mitra / Rekapitulasi & Pilih Posisi
    HRD->>Mitra: 11. Ekspor Rekapitulasi Excel (.xlsx) Kandidat Lolos HRD Per Mitra
    Mitra-->>HRD: 12. Tindak Lanjut Penerimaan Kandidat Siap Kerja
```

---

## 3. Fitur Utama & Epik Produk (*Epics & Feature Breakdown*)

```mermaid
mindmap
  root((KAM Recruit))
    EPIC 1: Glints Talent Sourcing
      Impor & Gabung Multi-File CSV
      Status Awal Belum Disortir
      Filter Posisi & Kualifikasi Manual
    EPIC 2: Komunikasi & Tracking WA
      Jadwal Serentak 8 Slot/Hari
      Template Pesan Formal Non-Emoji
      Status Kehadiran Realtime
    EPIC 3: Rekapitulasi Dua Tahap
      Rekap Tahap I Administrasi
      Rekap Tahap II Seleksi HRD
      Single Master Database
    EPIC 4: Dossier CV & Profil
      Timeline Pengalaman Kerja
      Verifikasi Sertifikat Pendidikan
      Salin Ringkasan Profil
    EPIC 5: Master Mitra & Ekspor Rekap
      CRUD Permintaan Mitra
      Ekspor Excel Per Mitra (.xlsx)
      Audit Trail Perubahan Status
```

---

## 4. Cerita Pengguna & Kriteria Keberterimaan (*User Stories & Acceptance Criteria*)

### Epic 1: Pengelolaan Bank Pelamar & Penyortiran Kualifikasi
#### US-01: Penyaringan Kualifikasi Administratif Cepat
> **Sebagai** HRD Recruiter PT KAM,  
> **Saya ingin** memfilter pelamar berdasarkan kriteria posisi, batas usia maksimal, pendidikan minimal, dan domisili penempatan,  
> **Sehingga** saya dapat menemukan kandidat yang relevan dalam hitungan detik tanpa membaca satu demi satu dokumen secara manual.

**Kriteria Keberterimaan (*Acceptance Criteria* - Gherkin):**
```gherkin
Scenario: Recruiter mengimpor multi-file CSV lalu menerapkan filter posisi Administrasi Support
  Given HRD telah mengunggah berkas CSV terpisah per posisi melalui modal Impor Data Glints
  When HRD membuka "Master Data Pelamar Terpusat" lalu memilih posisi "Administrasi Support" dan status "Lolos Sortir"
  Then tabel kandidat secara otomatis menampilkan hanya pelamar Administrasi Support yang memenuhi kriteria
  And jumlah counter pelamar tertera sesuai dengan jumlah baris yang tampil
  And lencana status "Siap Interview" tampil dengan warna biru korporat (#0F3D78)
```

---

### Epic 2: Pelacakan Komunikasi WhatsApp & Konfirmasi Wawancara
#### US-02: Broadcast Undangan Wawancara & Pencatatan Respons
> **Sebagai** HRD Recruiter PT KAM,  
> **Saya ingin** memilih template pesan formal WhatsApp tanpa emoji dan mencatat apakah pelamar bersedia, menolak, atau tidak merespons,  
> **Sehingga** *drop rate* (~60% pelamar yang batal) dapat terpantau dan tidak mengacaukan jadwal wawancara harian.

**Kriteria Keberterimaan (*Acceptance Criteria*):**
```gherkin
Scenario: Recruiter memperbarui respon pelamar yang tidak membalas pesan WhatsApp
  Given pelamar Budi telah dikirimi pesan undangan wawancara
  When recruiter memilih opsi status "Tidak Merespons" pada baris kandidat
  Then sistem memperbarui status kehadiran menjadi "Tidak Merespons"
  And metrik pada KPI card "Konfirmasi Hadir Interview" ter-update secara real-time
  And status kandidat tidak diikutsertakan ke dalam antrean wawancara aktif
```

---

### Epic 3: Rekapitulasi Seleksi Dua Tahap Terintegrasi
#### US-03: Rekapitulasi Tahap I & Tahap II pada 1 Master File Aman
> **Sebagai** HRD Recruiter dan Manajer Operasional,  
> **Saya ingin** memisahkan tab pandangan Rekapitulasi Tahap I (Administrasi) dan Tahap II (Wawancara HRD) dalam 1 basis data terpusat,  
> **Sehingga** data kualifikasi awal tidak pernah tertimpa (*overwritten*) saat nilai wawancara dimasukkan.

**Kriteria Keberterimaan (*Acceptance Criteria*):**
```gherkin
Scenario: Recruiter menginput keputusan wawancara HRD pada kandidat yang lolos sortir
  Given kandidat Dimas berada pada status "Lolos Sortir" dan "Bersedia Wawancara"
  When HRD membuka modal penilaian wawancara dan menginput skor 90 beserta catatan kualifikasi
  Then keputusan wawancara tersimpan pada baris database kandidat yang sama
  And riwayat status kualifikasi awal (Tahap I) tetap utuh
  And status HRD otomatis berubah menjadi "Lolos Seleksi HRD"
  And kartu kandidat otomatis muncul di Tab Penyerahan Berkas Mitra
```

---

### Epic 4: Pratinjau Dossier CV Lengkap dengan Pengalaman & Sertifikat
#### US-04: Tampilan CV Eksekutif dengan Rincian Pengalaman & Lisensi BNSP
> **Sebagai** HRD PT KAM dan User Perusahaan Mitra,  
> **Saya ingin** melihat pratinjau lembar CV kandidat yang menyajikan riwayat pengalaman kerja (jabatan, instansi, tugas) dan sertifikat resmi (BNSP, Kemnaker, no. registrasi),  
> **Sehingga** keabsahan kompetensi kandidat dapat ditinjau dengan cepat tanpa membaca file CSV mentah.

**Kriteria Keberterimaan (*Acceptance Criteria*):**
```gherkin
Scenario: Membuka pratinjau CV kandidat
  Given pengguna mengklik tombol "Lihat CV" pada kandidat "Budi Pratama"
  When modal pratinjau CV terbuka
  Then sistem menampilkan avatar inisial, kontak pribadi, pendidikan terakhir, dan status sortir
  And sistem menampilkan kartu pengalaman kerja beserta durasi dan poin tanggung jawab
  And sistem menampilkan kartu sertifikasi/ijazah dengan badge "Glints Verified" serta tag keahlian
```

---

### Epic 5: Master Mitra & Ekspor Rekapitulasi Kandidat Terpilih
#### US-05: Ekspor Rekapitulasi Excel Per Mitra / Posisi
> **Sebagai** Staf HRD PT KAM,  
> **Saya ingin** mengekspor daftar kandidat berstatus *Lolos Seleksi HRD* langsung per baris lowongan mitra dalam format Excel (`.xlsx`),  
> **Sehingga** dokumen rekapitulasi siap kirim ke pihak ketiga tersusun rapi dalam kurang dari 15 menit.

**Kriteria Keberterimaan (*Acceptance Criteria*):**
```gherkin
Scenario: Mengunduh rekap Excel kandidat lolos per posisi mitra
  Given terdapat kandidat yang lolos seleksi HRD pada posisi "Administrasi Support"
  When pengguna menekan tombol "Ekspor Excel" pada baris lowongan terkait di Master Mitra
  Then sistem mengunduh berkas .xlsx yang hanya berisi kandidat "Lolos Seleksi HRD" untuk posisi & mitra tersebut
  And berkas memuat kolom kontak, pendidikan, usia, domisili, durasi pengalaman, keputusan HRD, serta catatan evaluator
```

---

## 5. Matriks Prioritas Fitur (*MoSCoW Prioritization*)

| Kategori Prioritas | Fitur / Kemampuan | Justifikasi Bisnis |
| :--- | :--- | :--- |
| **Must Have (Wajib - v1.0)** | - Impor & repositori data pelamar Glints<br>- Filter parameter kualifikasi dasar<br>- Rekapitulasi Tahap I & Tahap II (1 database)<br>- Input keputusan wawancara HRD<br>- Modal CV Dossier (Pengalaman & Sertifikat)<br>- Print stylesheet CV A4 bebas elemen UI | Kebutuhan paling vital untuk menghentikan penggunaan spreadsheet manual yang rawan rusak. |
| **Should Have (Penting - v1.0)** | - Template WhatsApp formal otomatis<br>- Metrik pelacakan respons kandidat (40% vs 60%)<br>- Grid kartu kandidat siap serah ke mitra<br>- Salin ringkasan profil kandidat ke clipboard | Meningkatkan efisiensi kerja recruiter harian dan standarisasi pesan. |
| **Could Have (Tambahan - v1.1)** | - Integrasi WhatsApp Business Cloud API langsung<br>- Ekspor Excel rekapitulasi (.xlsx otomatis)<br>- Notifikasi email otomatis ke klien mitra | Memberikan kenyamanan tambahan jika sumber daya tersedia. |
| **Won't Have (Fase Ini)** | - Portal login pelamar mandiri (tetap Glints)<br>- Video interview terintegrasi (tetap Google Meet/tatap muka)<br>- Penggajian & absensi penempatan | Berada di luar batas masalah operasional kerja praktik PT KAM. |

