---
description: Engineering rules (pstack) for kam-recruit - Laziness Protocol, Comment Sicko, Prove It Works, Subtract Before You Add, and Boundary Discipline.
---

# Engineering Rules (pstack) — kam-recruit

Referensi lengkap: `agents.md` di root `kam-recruit`.

## 1. Laziness Protocol (Cari & Gunakan Ulang Sebelum Menulis Baru)
- Sebelum menulis helper, service, atau komponen baru, cari implementasi yang sudah ada di `src/` dan `public/js/`.
- Jangan menduplikasi logika parser CSV Glints, format jadwal wawancara, autentikasi/RBAC, atau ekspor Excel (`exceljs`).
- Hanya tambahkan dependensi npm baru jika kebutuhan tidak dapat dipenuhi dengan rapi oleh library yang sudah terpasang.

## 2. Comment Sicko (Zero Slop Comments)
- Dilarang menulis komentar yang hanya mengulang apa yang sudah jelas dari nama fungsi, variabel, atau baris kode berikutnya.
- Dilarang banner dekoratif (`// ========`, `/* -------- */`), penomoran langkah AI (`// 1. Validate...`), label kosong, atau JSDoc yang hanya mengulang nama method tanpa kontrak non-trivial.
- Pertahankan komentar yang menjelaskan **mengapa** ada keputusan non-obvious: aturan bisnis HRD/PT KAM, batasan MySQL/driver, keamanan/RBAC, atau workaround bug pihak ketiga.
- Hapus kode yang dikomentari (`commented-out code`) alih-alih menyimpannya sebagai arsip.

## 3. Subtract Before You Add
- Saat memperbaiki bug atau mengubah alur fitur, periksa kode/dependensi/dokumen terkait yang menjadi usang dan hapus bila sudah tidak terpakai di runtime maupun test aktif.
- Utamakan menghapus kode mati dan cabang logika berlebih sebelum menambah abstraksi baru.

## 4. Boundary Discipline
- Validasi dan bersihkan input pada batas sistem (upload CSV di `glintsParser.js`, request body/query di controller & middleware, parameter rute dinamis).
- Kode internal antar-modul yang sudah tervalidasi tidak perlu pengecekan defensif berulang atau fallback diam-diam yang menutupi bug.

## 5. Prove It Works
- Jangan pernah menyatakan selesai sebelum menjalankan verifikasi nyata setelah perubahan terakhir:
  - Cek sintaks (`node --check`) pada file yang diubah.
  - Jalankan `npm test` (`jest --runInBand --detectOpenHandles --forceExit`) dengan MySQL lokal aktif bila tersedia, dan laporkan hasil persis apa adanya (termasuk kegagalan bila DB tidak aktif).
  - Bila mengubah rute, UI, atau controller, verifikasi endpoint atau alur terkait benar-benar merespons sesuai harapan.
