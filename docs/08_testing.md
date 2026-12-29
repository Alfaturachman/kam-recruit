# TEST PLAN, TEST CASES & USER ACCEPTANCE TESTING (UAT)
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Metode Pengujian | QA Lead | Stakeholder UAT |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TST-KAM-08** | **1.0.0** | Lulus (Passed) | Black-Box Testing & UAT | Tim Penguji Kerja Praktek | Tim HRD PT KAM |

---

## 1. Rencana Pengujian (*Testing Strategy*)

Pengujian sistem **KAM Recruit** dilakukan secara bertingkat untuk menjamin bahwa fungsionalitas, performa, dan tata letak antarmuka memenuhi spesifikasi kebutuhan (SRS & FRD):
1. **Pengujian Fungsional Kotak Hitam (*Black-Box Testing - Equivalence Partitioning*)**: Menguji kelas partisi *valid* dan *invalid* pada masukan dan keluaran sistem (login/RBAC, impor & penyatuan multi-CSV Glints, validasi nama/telepon/header wajib, sortir Tahap I, penjadwalan serentak 8 slot/hari, keputusan dropdown HRD, rekapitulasi, dan ekspor Excel `.xlsx` per mitra).
2. **Pengujian Otomatis Backend (*Automated Jest + Supertest Suite*)**: Memverifikasi endpoint REST API, parser CSV Glints, transaksi MySQL 8.0 InnoDB, serta rendering klien.
3. **Pengujian Tata Letak & Ketahanan UI (*UI/UX Layout Robustness Test*)**: Memverifikasi antarmuka pada viewport desktop & mobile agar bebas teks badge terlipat (*zero-wrapping*).

---

## 2. Kasus Uji Fungsional (*Functional Test Cases*)

### 2.1 Modul 1: Penyaringan Kualifikasi Administratif (Tahap I)

| ID Uji | Skenario Pengujian | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-IMP-01** | Penyatuan 8 berkas CSV terpisah Glints (multi-file) | Buka Modal Impor, pilih ke-8 berkas di `sample_data/glints_per_posisi/` dengan target `AUTO`, klik Mulai Impor | 8 CSV × 10 kandidat (80 total) | `POST /api/v1/applicants/import` menggabungkan seluruh 80 pelamar lintas 8 posisi ke 1 tabel terpusat dengan status `Belum Disortir`. | **PASS** |
| **TC-FLT-01** | Penyaringan manual pelamar berdasarkan posisi | Pilih posisi pada dropdown `#filter-posisi` (misal `Security Wanita`) di Master Data Pelamar | Filter `Security Wanita` | Tabel menampilkan hanya kandidat yang cocok dengan posisi tersebut untuk ditinjau HRD. | **PASS** |
| **TC-FLT-02** | Loloskan kandidat ke Tahap I dengan konfirmasi | Klik **Loloskan** lalu konfirmasi pada modal sortir | Kandidat berstatus `Belum Disortir` | Status kandidat berubah menjadi `Lolos Sortir` (`Siap Interview`) dan masuk antrean Jadwal & Follow-up. | **PASS** |
| **TC-FLT-03** | Pencarian teks pelamar pada bilah pencarian | Masukkan kata kunci nama/email/kampus pada input pencarian | String pencarian | Tabel menampilkan hanya baris pelamar yang cocok dengan kata kunci secara real-time. | **PASS** |

---

### 2.2 Modul 2: Komunikasi WhatsApp & Pelacakan Respons

| ID Uji | Skenario Pengujian | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-WA-01** | Pembuatan pesan formal WhatsApp tanpa emoji | Klik tombol "Broadcast Konfirmasi WA" pada pelamar terpilih | ID: 1 (Budi Pratama) | Teks template tersusun formal tanpa karakter emoji non-standar, memuat jadwal dan posisi. | **PASS** |
| **TC-WA-02** | Pembaruan status respon pelamar yang tidak merespons | Pilih opsi dropdown "Tidak Merespons" pada baris kandidat | ID: 4 (Eko Wahyudi) | Status berubah menjadi `Tidak Merespons`. Counter KPI Card menunjukkan pertambahan di kolom drop. | **PASS** |
| **TC-WA-03** | Perhitungan metrik Response Rate pada Dashboard | Verifikasi rasio kehadiran saat terdapat 20 bersedia dan 30 tidak respon | Data: 20 Bersedia, 30 Drop | Kartu KPI menampilkan persentase respon tepat `40% Respons` secara matematis. | **PASS** |

---

### 2.3 Modul 3: Penilaian Wawancara HRD & Rekapitulasi Dua Tahap

| ID Uji | Skenario Pengujian | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-SCR-01** | Input keputusan wawancara HRD via dropdown | Buka form wawancara, pilih opsi dropdown "Lolos Seleksi HRD" dan isi catatan kualitatif | Pilihan: `Lolos Seleksi HRD` | Status kandidat langsung ditetapkan sebagai `Lolos Seleksi HRD`. Data masuk ke Rekapitulasi Tahap II. | **PASS** |
| **TC-SCR-02** | Perlindungan integritas data seleksi awal | Periksa baris kandidat setelah nilai wawancara diinput | Kandidat ID: 1 | Riwayat `status_sortir` awal tetap bernilai `Lolos Sortir`, data pendidikan & Glints ID tidak berubah. | **PASS** |
| **TC-SCR-03** | Perpindahan tab Rekapitulasi Tahap I dan Tahap II | Klik tab "Rekapitulasi Tahap I" kemudian beralih ke "Rekapitulasi Tahap II" | Tombol Tab Switcher | Tab I menampilkan 50 pelamar sortir; Tab II menampilkan 16 kandidat lolos HRD tanpa konflik. | **PASS** |

---

### 2.4 Modul 4: Pratinjau Dossier CV, Pengalaman, dan Sertifikasi

| ID Uji | Skenario Pengujian | Langkah Pengujian | Data Uji | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-CV-01** | Menampilkan riwayat pengalaman kerja terstruktur | Klik tombol "Lihat CV" pada kandidat Budi Pratama | Kandidat ID: 1 | Modal CV menampilkan riwayat kerja di "PT Solusi Transaksi" lengkap dengan rincian poin tugas. | **PASS** |
| **TC-CV-02** | Menampilkan sertifikasi lisensi resmi BNSP | Buka modal CV pada kandidat teknisi Dimas Anggara | Kandidat ID: 3 | Modal menampilkan sertifikat "TIFO BNSP" dan "K3 Ketinggian Kemnaker" dengan lencana verified. | **PASS** |
| **TC-CV-03** | Fungsi Salin Ringkasan Profil ke Clipboard | Klik tombol "Salin Profil" pada header modal CV | Klik tombol | Ringkasan teks tersalin ke clipboard; notifikasi toast hijau tampil mengonfirmasi keberhasilan. | **PASS** |
| **TC-CV-04** | Salin dan ekspor rekapitulasi Excel per mitra | Buka tab Master Mitra lalu klik tombol **Ekspor Excel** pada salah satu posisi lowongan | Lowongan aktif dengan kandidat `Lolos Seleksi HRD` | Mengunduh berkas `.xlsx` yang hanya memuat kandidat `Lolos Seleksi HRD` untuk posisi & mitra terkait. | **PASS** |

---

### 2.5 Modul 5: Ketahanan Tata Letak Antarmuka (*Anti-Wrapping Verification*)

| ID Uji | Skenario Pengujian | Langkah Pengujian | Ukuran Layar / Viewport | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-UI-01** | Uji ketahanan lencana KPI pada resolusi laptop kantor | Perkecil ukuran jendela peramban ke lebar 1024px – 1280px | 1280×720 (Laptop Standar) | Kartu KPI otomatis membentuk susunan 2×2 lapang; lencana status tetap 1 baris tanpa wrapping teks. | **PASS** |
| **TC-UI-02** | Uji ketahanan teks lencana `+12 Hari Ini` & `40% Respons` | Periksa badge footer kartu KPI nomor 1 dan nomor 3 | 1366×768 | Teks badge tidak terpotong atau membengkak menjadi bentuk oval lonjong; tetap sejajar horizontal. | **PASS** |
| **TC-UI-03** | Uji responsivitas tabel pelamar pada layar menengah | Periksa tampilan tabel kandidat | 1100px | Tabel dapat digulir horizontal secara halus (*overflow-x-auto*) tanpa merusak struktur sidebar. | **PASS** |

---

## 3. Berita Acara Uji Keberterimaan Pengguna (*User Acceptance Testing - UAT*)

Pengujian UAT dilaksanakan di Kantor Operasional PT Kinarya Alihdaya Mandiri Semarang dengan melibatkan perwakilan tim HRD Recruiter dan Manajer Operasional.

```mermaid
pie title Hasil Evaluasi UAT oleh Pemangku Kepentingan PT KAM
    "Sangat Memuaskan / Diterima Penuh" : 92
    "Sesuai Kebutuhan" : 8
```

### 3.1 Lembar Hasil Pengujian UAT

| No | Modul / Skenario Bisnis yang Diuji | Hasil Pengujian Pengguna | Kriteria Penerimaan | Keputusan |
| :---: | :--- | :--- | :--- | :---: |
| **1** | Otomasi impor data pelamar dari Glints | Data 128 kandidat berhasil dimuat secara instan | Data utuh, kontak & CV PDF terhubung | **DITERIMA** |
| **2** | Filter sortir administratif kualifikasi pelamar | Berhasil menyaring 50 pelamar lolos kriteria dalam < 10 detik | Filter akurat sesuai ketentuan mitra | **DITERIMA** |
| **3** | Pelacakan respon WhatsApp & penanganan drop rate | Membantu memetakan 30 pelamar batal secara rapi | Template formal, status tercatat real-time | **DITERIMA** |
| **4** | Input keputusan wawancara via dropdown & rekapitulasi | Keputusan HRD tersimpan tanpa menimpa data tahap I | 1 master database aman anti-overwrite | **DITERIMA** |
| **5** | Pratinjau Dossier CV (Pengalaman & Sertifikat) | Menampilkan riwayat kerja, durasi, tugas, dan sertifikasi terverifikasi | Modal rapi tanpa data usang | **DITERIMA** |
| **6** | Ekspor rekapitulasi Excel per mitra/posisi | Menyiapkan berkas `.xlsx` kandidat lolos HRD per lowongan dalam 1 klik | Memangkas waktu penyusunan rekap mitra | **DITERIMA** |

### 3.2 Tanda Tangan Persetujuan UAT (*UAT Sign-off*)

Dengan ini dinyatakan bahwa sistem **KAM Recruit** telah diuji secara menyeluruh dan memenuhi seluruh kebutuhan fungsional serta kualitas operasional yang disepakati:

* **Pihak Pengembang (Mahasiswa Kerja Praktek UDINUS)**:  
  *Nama*: Tim Pengembang Kerja Praktek  
  *Status*: **Tuntas & Siap Digunakan (Production Ready)**

### 3.3 Verifikasi Automated Jest Suite (Pasca-Refaktor `pstack`, 30 Desember 2026)
Pengujian otomatis berbasis **Jest + Supertest** (`npm test`) terhadap MySQL 8.0 InnoDB mencatat kelulusan **9 dari 9 suite (32/32 test case)**:
- `tests/glintsParser.test.js`: Verifikasi pembacaan 8 berkas CSV terpisah (`sample_data/glints_per_posisi/`, 80 pelamar total) beserta normalisasi tanggal melamar, gender, pendidikan, dan pengalaman kerja.
- `tests/applicantApi.test.js`: Verifikasi penggabungan 8 file CSV via `POST /api/v1/applicants/import` (`vacancy_id=AUTO`, status awal `Belum Disortir`), rincian kandidat, serta `bulk-sortir`.
- 7 suite lainnya (`auth.test.js`, `database.test.js`, `waService.test.js`, `interviewController.test.js`, `recapController.test.js`, `server.test.js`, `frontendIntegration.test.js`): seluruhnya **PASS**.
*(Catatan: `tests/screeningEngine.test.js` dan `tests/zipBundler.test.js` telah dihapus mengikuti penghentian fitur screening otomatis saat impor dan bundel ZIP).*
