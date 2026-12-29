# USER & ADMINISTRATOR MANUAL
## KAM RECRUIT - SISTEM MANAJEMEN REKRUTMEN TENAGA KERJA OUTSOURCING
### PT KINARYA ALIHDAYA MANDIRI (PT KAM)

---

| Dokumen ID | Versi | Status | Sasaran Pembaca | Tanggal Rilis |
| :--- | :--- | :--- | :--- | :--- |
| **MNL-KAM-09** | **1.0.0** | Final Panduan | HRD Recruiter, Manajer, & Admin PT KAM | 30 Oktober 2026 |

---

## 1. Pendahuluan & Akses Sistem

### 1.1 Persyaratan Peramban Web (*Browser Requirements*)
Aplikasi **KAM Recruit** dapat diakses melalui komputer kerja dengan peramban modern terkini:
* Google Chrome versi 100 ke atas (Sangat Disarankan).
* Microsoft Edge versi 100 ke atas.
* Mozilla Firefox versi 100 ke atas.
* Resolusi layar yang disarankan: Minimal 1366 × 768 piksel.

### 1.2 Masuk ke Dalam Sistem (*Login*)
1. Buka peramban dan akses alamat URL sistem: `http://localhost:3000` (atau domain produksi `https://recruit.kinarya.co.id`).
2. Masukkan **Username** (`hrd_kam` untuk **Staf HRD** Retno Dwi Kurniati, atau `pimpinan_kam` untuk **Pimpinan** Iing Ariesta Sari) dan kata sandi akun Anda.
3. Klik tombol **Masuk ke Workspace**.
4. Untuk keluar dari sistem, klik area profil di pojok kanan atas header untuk membuka pop-up menu lalu pilih **Keluar**.

---

## 2. Navigasi & Memahami Dashboard Utama

Setelah berhasil masuk, Anda akan disambut oleh Dashboard Utama yang terbagi menjadi beberapa area kerja:

```
+=======================================================================================+
| [KAM] KAM RECRUIT                                                  [Retno Dwi Kurniati] |
+=======================================================================================+
| [NAVIGASI TAB]                                                                        |
| [1. Dashboard]  [2. Bank Pelamar]  [3. Interview WA]  [4. Rekapitulasi]  [5. Mitra]   |
+---------------------------------------------------------------------------------------+
|  +---------------+  +---------------+  +---------------+  +---------------+           |
|  | TOTAL LAMARAN |  | LOLOS SORTIR  |  | KONFIRMASI WA |  | SIAP KE MITRA |           |
|  | 128 Kandidat  |  | 50 Orang      |  | 20 / 50 Hadir |  | 16 Kandidat   |           |
|  | [+12 Hari Ini]|  | [39% Lolos]   |  | [40% Respons] |  | [Siap Kirim]  |           |
|  +---------------+  +---------------+  +---------------+  +---------------+           |
+=======================================================================================+
```


### 2.1 Akses Langsung Berbasis Rute URL (*Dedicated URL Routes*)
Sistem mendukung perutean URL langsung (*Direct Deep-Link*) sehingga Anda dapat menyimpan pintasan (*bookmark*), membagikan tautan, atau menggunakan tombol *Back/Forward* peramban:

| Alamat URL Peramban | Modul Antarmuka | Fungsi Utama |
| :--- | :--- | :--- |
| `http://localhost:3000/dashboard` | **Dashboard** | Metrik analitik rekrutmen & grafik rekapitulasi bulanan riil (Jan–Des) |
| `http://localhost:3000/pelamar` | **Data Pelamar** | Master Data Pelamar, penyatuan multi-CSV & sortir manual HRD (`Staf HRD`) |
| `http://localhost:3000/interview` | **Jadwal & Follow-up** | Penjadwalan serentak 8 slot/hari & gateway WhatsApp Web (`Staf HRD`) |
| `http://localhost:3000/rekapitulasi` | **Rekapitulasi Data** | Matriks evaluasi hasil seleksi Tahap I & Tahap II + ekspor Excel (`Staf HRD` & `Pimpinan`) |
| `http://localhost:3000/mitra` | **Master Mitra** | Manajemen CRUD permintaan mitra aktif & Ekspor Excel per mitra (`Staf HRD`) |
| `http://localhost:3000/pengguna` | **Manajemen Pengguna** | Tambah, edit, dan hapus akun pengguna sistem (`Pimpinan`) |

### 2.2 Makna 4 Kartu Metrik KPI Atas:
1. **Total Lamaran (Glints)**: Jumlah seluruh berkas pendaftaran yang diimpor dari portal lowongan kerja Glints.
2. **Lolos Sortir Kualifikasi (Tahap I)**: Jumlah pelamar yang lolos seleksi administratif setelah ditinjau HRD.
3. **Konfirmasi Hadir Interview**: Menggambarkan kondisi respon pelamar yang bersedia hadir wawancara.
4. **Lolos HRD (Tahap II)**: Jumlah kandidat yang telah menyelesaikan wawancara HRD dengan keputusan `Lolos Seleksi HRD`.

---

## 3. Panduan Operasional Per Modul

### 3.1 Modul 1: Master Data Pelamar Terpusat (Impor Multi-File CSV & Sortir Administratif)
Gunakan modul ini untuk menggabungkan berkas CSV ekspor Glints yang terpisah per posisi ke dalam satu tempat dan menyaring kandidat secara terpusat.

```mermaid
flowchart TD
    A[Buka Tab Data Pelamar & Klik 'Impor Data Glints'] --> B[Pilih 1 File Gabungan atau Beberapa CSV per Posisi sekaligus]
    B --> C[Pilih Target 'Otomatis Gabungkan Sesuai Job Title' -> Mulai Impor]
    C --> D[Seluruh Kandidat Lintas Posisi Tersatu dengan Status 'Belum Disortir']
    D --> E[HRD Saring Manual via Filter Posisi/Pendidikan/Cari]
    E --> F[Klik 'Loloskan' atau Seleksi Massal -> Konfirmasi Modal]
    F --> H[Kandidat Masuk Antrean Lolos Sortir Tahap I]
```

* **Langkah Menggabungkan Berkas Glints & Penyortiran Cepat**:
  1. Klik tab **Data Pelamar**, lalu tekan tombol **Impor Data Glints**.
  2. Pada dialog impor, biarkan pilihan target pada **Otomatis Gabungkan Sesuai Kolom Job Title (Multi-File / Multi-Posisi)** agar sistem otomatis mengarahkan tiap pelamar ke lowongan posisinya masing-masing.
  3. Klik area unggah lalu pilih **satu berkas gabungan** (`sample_data/glints_all_posisi.csv`) atau blok **sekaligus beberapa berkas terpisah per posisi** (misal ke-8 berkas di `sample_data/glints_per_posisi/`), lalu klik **Mulai Impor & Parsing**.
  4. Gunakan dropdown filter posisi (terisi dinamis dari lowongan aktif, misalnya *Administrasi Support*, *Technical Support*, *Sales Marketing*, *Team Leader Sales*, *Customer Engineer*, *Operator Mekanik*, *Security Pria*, atau *Security Wanita*) untuk menyaring seluruh kandidat di 1 tabel terpusat.
  5. Periksa kolom **Pengalaman & Sertifikat** pada baris kandidat untuk melihat sekilas masa kerja dan pendidikan/sertifikasi yang dimiliki.
  6. Klik tombol **Lihat CV** untuk memeriksa riwayat detail di modal dossier.
  7. Jika memenuhi kriteria, klik tombol biru **Loloskan** pada kolom aksi. Sistem akan menampilkan **Modal Konfirmasi Loloskan Pelamar** untuk memverifikasi keputusan Anda. Klik **Ya, Loloskan** untuk mengonfirmasi. Status kandidat akan berubah menjadi `Siap Interview` (Lolos Sortir).
  8. **Membatalkan Status Lolos (*Revert*)**:
     - Jika terdapat kekeliruan atau kandidat perlu ditinjau ulang, klik tombol **Batalkan** di bawah label `Siap Interview`.
     - Konfirmasi pembatalan pada modal dialog. Status kandidat akan dikembalikan ke `Belum Disortir`, jadwal wawancara dibatalkan, dan respon kehadiran di-reset ke `Belum Dihubungi`.
  9. **Penyortiran Massal (*Bulk Action*)**:
     - Centang kotak di sebelah kiri nama pelamar yang ingin diproses secara serentak.
     - Klik tombol **Tandai Lolos Sortir** pada bilah atas tabel untuk meloloskan semua kandidat yang dipilih melalui dialog konfirmasi massal.
     - Klik tombol **Batalkan Sortir** untuk membatalkan status lolos kandidat yang dipilih secara serentak.

---

### 3.2 Modul 2: Pelacakan Komunikasi WhatsApp & Konfirmasi Hadir
Modul ini digunakan untuk menghubungi kandidat via WhatsApp dan mendokumentasikan ketersediaan hadir wawancara.

1. Klik tab **Interview & Follow-up**.
2. Klik tombol **Broadcast Konfirmasi WA** pada pelamar yang lolos sortir.
3. Sistem secara otomatis membuka tautan WhatsApp resmi dengan template pesan bahasa Indonesia formal tanpa emoji:
   > *"Selamat Siang Bpk/Ibu [Nama Pelamar], Kami dari Tim HRD PT Kinarya Alihdaya Mandiri mengundang Anda untuk mengikuti sesi wawancara..."*
4. **Memperbarui Status Respon Pelamar & Jadwal Wawancara**:
   - Jika pelamar membalas dan menyetujui jadwal, pilih status **Bersedia**.
   - Jika pelamar mengonfirmasi mengundurkan diri/bekerja di tempat lain, pilih **Menolak / Batal**.
   - Jika pesan centang dua namun tidak ada balasan setelah 3x follow-up, pilih **Tidak Merespons**.
5. **Pengaturan Tanggal & Waktu Wawancara Presisi (Date & Time Picker)**:
   - Klik tombol **Ubah Jadwal** pada kandidat untuk membuka modal `#modal-schedule`.
   - Pilih tanggal menggunakan kalender (*Date Picker*) dan tentukan jam (*Time Picker*) dalam WIB.
   - Kotak pratinjau format WhatsApp otomatis memperbarui kalimat jadwal secara riil (contoh: *Kamis, 5 November 2026 pukul 09.00 WIB*).
   - **Terapkan Serentak**: Centang opsi *"Terapkan tanggal & jam ini serentak ke semua kandidat"* untuk menyinkronkan seluruh jadwal kandidat wawancara sekaligus tanpa perlu mengedit satu per satu.
   - Recruiter juga dapat mengklik tombol **Atur Jadwal Serentak** pada banner atas modul untuk membuka dialog pengaturan serentak.
6. **Mengubah & Mengkustomisasi Template WhatsApp**:
   - Pada panel sebelah kanan (*Template WhatsApp Otomatis*), klik tombol **Edit Template**.
   - Pilih kategori template yang ingin disesuaikan (*Undangan*, *H-1*, atau *Lolos HRD*).
   - Sunting kata-kata draf pesan sesuai kebutuhan komunikasi. Sisipkan parameter dinamis otomatis dengan mengklik tag variabel: `+ {nama}`, `+ {posisi}`, `+ {mitra}`, atau `+ {jadwal}`.
   - Klik **Simpan Perubahan Template** agar template kustom tersimpan secara permanen di peramban (`localStorage`), atau klik **Kembalikan Standar** untuk kembali ke draf resmi PT KAM.
   - Sebelum mengirim, draf pesan pada kotak pratinjau juga dapat diedit secara langsung (*on-the-fly*) untuk penyesuaian khusus per kandidat.

---

### 3.3 Modul 3: Penilaian Wawancara HRD & Rekapitulasi Dua Tahap
Gunakan modul ini pada saat dan setelah sesi wawancara tatap muka atau Google Meet berlangsung.

1. Buka tab **Interview & Follow-up** atau **Rekapitulasi Seleksi**.
2. Klik tombol **Keputusan Wawancara** pada kandidat yang telah menyelesaikan sesi wawancara.
3. Form modal keputusan wawancara akan muncul:
   - Pada dropdown **Keputusan Hasil Wawancara HRD**, pilih langsung:
     * **`Lolos Seleksi HRD`** (jika kandidat memenuhi standar kompetensi & siap dikirim ke mitra).
     * **`Tidak Lolos`** (jika kandidat tidak memenuhi kriteria wawancara).
   - Tuliskan catatan kualitatif recruiter pada kotak **Catatan Evaluator Wawancara HRD** (observasi sikap, kesiapan kerja shift, dan catatan khusus).
4. Klik **Simpan Keputusan & Perbarui Rekap**:
   - Status kandidat langsung diperbarui tanpa perhitungan rumus angka bobot.
   - Kandidat yang lolos otomatis tercatat pada **Rekapitulasi Tahap II** dan siap diserahkan ke mitra.
   - Data kualifikasi awal (Tahap I) tetap aman dan tidak pernah tertimpa di master database.
5. **Navigasi & Paginasi Tabel Rekapitulasi**:
   - Recruiter dapat beralih antara **Rekapitulasi Tahap I** dan **Rekapitulasi Tahap II** melalui tombol pil navigasi di atas tabel.
   - Tabel dilengkapi kontrol paginasi dengan pilihan baris: **5, 10, 25, atau 50** kandidat per halaman.
   - Nomor urut baris (*No*) secara cerdas menyesuaikan offset halaman yang sedang aktif.

---

### 3.4 Modul 4: Pratinjau Lembar CV Dossier
Modul ini menyajikan rincian profil pelamar berstandar Apple HIG lengkap dengan riwayat pengalaman dan sertifikasi pendidikan.

1. Klik tombol **Lihat CV** di mana pun tombol tersebut berada pada tabel atau kartu.
2. Modal CV Dossier akan menampilkan:
   - Identitas avatar dan lencana status sortir pelamar.
   - Kontak terhubung (WhatsApp, Email, Pendidikan Terakhir beserta kampus & jurusan, serta Domisili & Usia).
   - **Riwayat Pengalaman Kerja**: Menampilkan nama perusahaan, durasi berbahasa Indonesia, lokasi, dan rincian tanggung jawab (`Responsibilities`).
   - **Sertifikat & Pendidikan Terverifikasi**: Menampilkan ijazah/kompetensi dan lencana `Glints Verified` pada kartu penuh.
   - **Kompetensi Utama**: Pill tag keahlian teknis kandidat.
3. **Menyalin Profil Cepat**:
   - Klik tombol **Salin Profil** untuk menyalin ringkasan profil kandidat ke *clipboard* perangkat recruiter.
4. **Menutup Modal Dialog Fleksibel (*Non-Strict Dismiss*)**:
   - Seluruh jendela modal dalam sistem (Dossier CV, Keputusan Wawancara, Impor Glints, Tambah Mitra, Jadwal Wawancara, Pengguna, dan Konfirmasi Sortir) dapat ditutup dengan mengklik area luar dialog, tombol **Tutup / Batal**, atau tombol `Escape`.

---

### 3.5 Modul 5: Master Mitra Rekanan & Ekspor Rekap Excel Per Mitra
Modul ini merupakan pusat kendali untuk mengelola permintaan kebutuhan tenaga kerja dari perusahaan mitra rekanan (*outsource clients*), pemantauan kuota penempatan, serta ekspor daftar kandidat `Lolos Seleksi HRD` per posisi/mitra dalam format Excel (`.xlsx`).

Akses modul ini melalui URL `http://localhost:3000/mitra` atau klik menu **Master Mitra** pada bilah navigasi.

#### A. Mengelola Permintaan Mitra Aktif
1. **Memantau Indikator Kuota Mitra**:
   - Perhatikan 4 kartu mini metrik di bagian atas: *Total Permintaan Posisi*, *Target Kuota Mitra*, *Kandidat Lolos Seleksi*, dan *Rasio Pemenuhan Kuota (%)*.
2. **Menambahkan Permintaan Mitra Baru (Create)**:
   - Klik tombol biru **+ Tambah Permintaan Mitra** di pojok kanan atas dan lengkapi data lowongan (Posisi Jabatan, Perusahaan Mitra, Kota Penempatan, Target Kuota, Pendidikan Minimal, Usia Maksimal, Status), lalu klik **Simpan Data**.
3. **Mencari & Menyaring Data Lowongan**:
   - Gunakan kotak pencarian posisi/mitra dan *dropdown* filter status (`Semua`, `Dibuka`, `Ditutup`, `Arsip`).
4. **Mengubah, Toggle Status, & Menghapus Permintaan Mitra**:
   - Klik tombol ikon pensil (**Edit**), klik langsung kapsul status (`Dibuka` <-> `Ditutup`), atau klik ikon tong sampah (**Hapus**) pada baris lowongan.
5. **Ekspor Excel (`.xlsx`) Per Mitra / Posisi**:
   - Klik tombol **Ekspor Excel** pada baris posisi lowongan yang diinginkan untuk mengunduh berkas `.xlsx` berisi kandidat berstatus `Lolos Seleksi HRD` khusus posisi & mitra tersebut (`Rekap_Lolos_[Mitra]_[Posisi]_[Tanggal].xlsx`).

---

### 3.6 Navigasi Paginasi Universal & Pengaturan Ukuran Tampilan Data
Setiap modul tabel data dan kartu kandidat (Master Data Pelamar, Daftar Lowongan Dashboard, Jadwal & Follow-up Wawancara, Permintaan Mitra Aktif, dan Tabel Penyerahan CV ke Mitra) dilengkapi bilah kontrol paginasi universal berstandar Apple HIG:

1. **Mengubah Jumlah Data yang Ditampilkan (*Page Size*)**:
   - Gunakan menu *dropdown* di sisi kanan bawah tabel dengan opsi terstandarisasi: **5, 10, 20, atau 50** data per halaman.
2. **Navigasi Halaman**:
   - Klik tombol nomor halaman (1, 2, 3, dst.) untuk melompat langsung ke halaman yang diinginkan. Halaman yang sedang aktif ditandai warna biru korporat PT KAM (`bg-blue-900 text-white font-bold`).
   - Gunakan tombol **Sebelumnya** dan **Selanjutnya** untuk beralih halaman secara bertahap.
3. **Penyaringan & Pencarian Cerdas**:
   - Saat Anda mengetik di kolom pencarian atau mengubah filter dropdown, sistem secara otomatis mengatur ulang posisi ke halaman pertama (*page 1*) agar seluruh hasil saringan dapat langsung ditinjau.

---

## 4. Panduan Pemecahan Masalah (*Troubleshooting*)

| Masalah yang Sering Dihadapi | Kemungkinan Penyebab | Langkah Solusi |
| :--- | :--- | :--- |
| Teks lencana status tampak terlipat menjadi 2 baris | Menggunakan peramban versi usang atau cache belum dibersihkan | Lakukan *Hard Refresh* pada peramban dengan menekan `Ctrl + F5`. Sistem telah dilengkapi perlindungan `whitespace-nowrap shrink-0`. |
| Tombol WhatsApp Web tidak otomatis terbuka | Fitur *Pop-up Blocker* peramban aktif | Izinkan (*Allow*) pop-up untuk domain `recruit.kinarya.co.id` pada bilah alamat peramban. |
| Cetakan PDF menyertakan latar belakang abu-abu | Opsi *Background Graphics* di jendela print tidak dicentang | Centang opsi **Background graphics** pada menu *More settings* di jendela cetak browser agar warna badge tercetak sempurna. |
| Keputusan tidak tersimpan | Koneksi jaringan terputus saat simpan data | Pastikan koneksi stabil dan pilih opsi dropdown yang tersedia. |

