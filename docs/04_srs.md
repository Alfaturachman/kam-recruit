# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)
*Standar Dokumen: IEEE Std 830-1998 (Recommended Practice for Software Requirements Specifications)*

---

| Dokumen ID | Versi | Status | Tanggal Berlaku | Penulis | Reviewer |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SRS-KAM-04** | **1.0.0** | Disetujui (Approved) | 30 Oktober 2026 | Tim Kerja Praktik UDINUS | Tim Teknis & HRD PT KAM |

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Tujuan dari dokumen *Software Requirements Specification* (SRS) ini adalah untuk mendokumentasikan spesifikasi teknis lengkap dari perangkat lunak **KAM Recruit** yang dikembangkan untuk PT Kinarya Alihdaya Mandiri. Dokumen ini menjadi pedoman bagi pengembang perangkat lunak, *tester* penjamin mutu (*Quality Assurance*), dan penguji akademik Universitas Dian Nuswantoro dalam mengevaluasi kesesuaian implementasi sistem.

### 1.2 Ruang Lingkup Sistem
Aplikasi **KAM Recruit** adalah sistem manajemen rekrutmen berbasis web (*Web-based Recruitment Management System*) yang berfokus pada penyatuan berkas CSV pelamar Glints lintas posisi ke satu basis data, penyortiran manual oleh HRD, penjadwalan wawancara serentak serta pelacakan respon via WhatsApp, pengelolaan keputusan wawancara HRD via dropdown (`Lolos Seleksi HRD` / `Tidak Lolos`), pemeliharaan rekapitulasi dua tahap pada basis data tunggal, serta ekspor rekapitulasi Excel (`.xlsx`) per mitra/posisi untuk diserahkan ke pihak ketiga.

### 1.3 Definisi, Akronim, dan Singkatan
* **PT KAM**: PT Kinarya Alihdaya Mandiri.
* **Glints**: Portal eksternal penarikan kandidat (*talent recruitment portal*).
* **CV Dossier**: Tampilan profil pelamar di modal sistem yang memuat identitas, riwayat pekerjaan, tanggung jawab, dan sertifikat/ijazah terverifikasi.
* **FTTH**: *Fiber to the Home* (bidang penempatan teknisi jaringan mitra).
* **BNSP**: Badan Nasional Sertifikasi Profesi.
* **NFR**: *Non-Functional Requirements* (Kebutuhan Non-Fungsional).
* **Apple HIG**: *Apple Human Interface Guidelines* (standar desain antarmuka bersih, bersudut halus/squircle, dan tipografi hierarkis).
* **UU PDP**: Undang-Undang Perlindungan Data Pribadi Republik Indonesia No. 27 Tahun 2022.

---

## 2. Gambaran Umum Sistem (*Overall Description*)

### 2.1 Perspektif Produk
Sistem **KAM Recruit** merupakan sistem aplikasi web mandiri (*self-contained internal web system*) yang dipasang pada lingkungan server intranet/cloud PT KAM. Sistem bertindak sebagai jembatan operasional (*operational bridge*) yang menghubungkan data mentah pendaftar Glints dengan kebutuhan berkas kandidat siap kerja oleh korporasi mitra.

```mermaid
graph TD
    A[Portal Glints Eksternal] -->|Berkas Ekspor CSV / XLSX| B[KAM Recruit Web Application]
    B --> C[(Master Database MySQL 8.0)]
    B -->|WhatsApp Web Protocol| D[Kandidat Pelamar]
    B -->|Ekspor Excel .xlsx Per Mitra/Posisi| E[Korporasi Mitra Rekanan]
    subgraph Lingkungan Internal PT KAM
        B
        C
    end
```

### 2.2 Karakteristik Pengguna
1. **Staf HRD**: Operator harian seleksi dengan hak penuh atas modul Data Pelamar, Jadwal & Follow-up, Rekapitulasi Data, Master Mitra, serta ekspor Excel.
2. **Pimpinan PT KAM**: Pengguna tingkat eksekutif/supervisor dengan hak akses baca pada Dashboard dan Rekapitulasi Data serta hak penuh Manajemen Pengguna.

### 2.3 Batasan Umum Perancangan
1. Sistem dibangun berbasis web responsif desktop (*desktop-first*) dengan prioritas resolusi monitor kerja 1366×768 (standar laptop kantor) hingga 1920×1080 (Full HD).
2. Kode warna antarmuka wajib mengacu pada identitas jenama PT KAM: *Corporate Blue* (`#0F3D78`) dan *Corporate Red* (`#D32F2F`).
3. Gaya antarmuka mengikuti prinsip *Apple Human Interface Guidelines* (kartu berlatar putih bersih, bayangan difus lembut, tanpa garis ornamen *AI-slop* berlebihan).
4. Tidak ada karakter emoji pada template pesan resmi korporat.

---

## 3. Kebutuhan Antarmuka Eksternal (*External Interface Requirements*)

### 3.1 Antarmuka Pengguna (*User Interface*)
* **Dashboard Funnel**: Memvisualisasikan konversi pelamar (Total Pelamar -> Lolos Sortir Tahap I -> Hadir Interview -> Lolos HRD Tahap II).
* **Tabel Interaktif Bank Pelamar**: Menampilkan data kandidat dengan kolom sortir, pencarian teks, dan filter parameter dinamis.
* **Modal CV Dossier**: Menampilkan riwayat pengalaman kerja (jabatan, perusahaan, durasi, lokasi, tanggung jawab) dan ijazah/sertifikat terverifikasi serta tombol salin ringkasan profil.

### 3.2 Antarmuka Perangkat Lunak
* **Sistem Operasi Server**: Linux Ubuntu Server 22.04 LTS / Windows.
* **Runtime / Backend**: Node.js v20 LTS + Express.js.
* **Basis Data**: MySQL 8.0 (Engine InnoDB dengan dukungan transaksi ACID).
* **Peramban Klien**: Google Chrome (v100+), Microsoft Edge (v100+), Mozilla Firefox (v100+), Apple Safari (v15+).

### 3.3 Antarmuka Komunikasi
* Protokol komunikasi klien-ke-server menggunakan **HTTPS** dengan sertifikat TLS 1.3 terenkripsi.
* Pemanggilan data asinkronus menggunakan arsitektur RESTful JSON (*Fetch API*).
* Integrasi komunikasi kandidat menggunakan skema URI WhatsApp resmi: `https://api.whatsapp.com/send?phone=...&text=...`.

---

## 4. Kebutuhan Non-Fungsional (*Non-Functional Requirements - NFR*)

```mermaid
mindmap
  root((NFR KAM Recruit))
    Kinerja & Kecepatan
      Waktu muat laman kurang dari 1.5 detik
      Query filter kurang dari 300 milidetik
      Ekspor Excel kurang dari 5 detik
    Keamanan & Privasi
      Enkripsi hash kata sandi dan JWT HttpOnly cookie
      Kepatuhan UU PDP No 27 Tahun 2022
      Pencegahan XSS dan SQL Injection
    Keandalan & Ketersediaan
      Uptime operasional 99.5 persen
      Pencadangan otomatis harian
      Audit Trail perubahan status
    Usabilitas & Aksesibilitas
      Apple Human Interface Guidelines
      Tahan resolusi layar 1366x768
      Lencana anti-wrap mutlak
```

### 4.1 Kinerja (*Performance Requirements*)
* **NFR-PERF-01**: Waktu muat awal halaman (*Initial Page Load*) tidak boleh melebihi **1.5 detik** pada koneksi internet pita lebar standar (10 Mbps).
* **NFR-PERF-02**: Eksekusi filter data pelamar pada tabel harus merespons dalam waktu kurang dari **300 milidetik** untuk dataset hingga 10.000 pelamar.
* **NFR-PERF-03**: Pembentukan berkas rekapitulasi Excel (`.xlsx`) menggunakan `ExcelJS` harus selesai dalam waktu kurang dari **5 detik**.

### 4.2 Keamanan & Perlindungan Data (*Security & Privacy Requirements*)
* **NFR-SEC-01**: Seluruh kata sandi akun pengguna wajib di-hash dengan salt kriptografis (`scrypt` pada `authService.js`) dan autentikasi memakai JWT (`HttpOnly` cookie / `Bearer` header).
* **NFR-SEC-02**: Kepatuhan terhadap UU Perlindungan Data Pribadi (UU PDP): Data sensitif pelamar (kontak, alamat, CV) hanya boleh diakses oleh akun dengan peran recruiter/manajer yang terotentikasi.
* **NFR-SEC-03**: Seluruh *input* pengguna wajib disanitasi menggunakan mekanisme *parameterized queries* untuk mencegah serangan *SQL Injection*, serta *output escaping* untuk mencegah *Cross-Site Scripting (XSS)*.
* **NFR-SEC-04**: Sesi pengguna (*session*) harus kedaluwarsa secara otomatis setelah 60 menit tidak ada aktivitas (*idle timeout*).

### 4.3 Keandalan & Integritas (*Reliability & Availability Requirements*)
* **NFR-REL-01**: Tingkat ketersediaan sistem (*System Availability*) minimal **99.5%** pada jam kerja operasional PT KAM (Senin – Jumat, pukul 08.00 – 17.00 WIB).
* **NFR-REL-02**: Integritas 1 Master Database: Setiap perubahan status seleksi kandidat (dari Tahap I hingga Tahap II) harus dicatat dalam tabel *audit log* dengan atribut `user_id`, `candidate_id`, `old_status`, `new_status`, dan `timestamp`.

### 4.4 Portabilitas & Ketahanan Tampilan (*Portability & UI Robustness*)
* **NFR-POR-01**: Antarmuka harus mempertahankan keterbacaan penuh tanpa elemen pecah (*zero-breaking layout*) pada resolusi layar mulai dari 1024×768 hingga 2560×1440.
* **NFR-POR-02**: Setiap elemen badge status dan teks numerik wajib dilindungi aturan `whitespace-nowrap shrink-0` untuk menjamin tidak ada pembengkokan teks menjadi 2–3 baris (*anti-wrapping protection*).

---

## 5. Batasan & Aturan Arsitektur (*Architectural Constraints*)
1. Arsitektur perangkat lunak harus memisahkan logika presentasi antarmuka, logika bisnis seleksi, dan lapisan akses basis data (*Separation of Concerns*).
2. Sistem tidak boleh menyimpan berkas CV PDF langsung di dalam kolom basis data (*BLOB anti-pattern*), melainkan menyimpannya pada direktori penyimpanan terisolasi (*filesystem storage*) dengan referensi nama file di database.

