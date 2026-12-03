# MoodPixel

**Jurnal suasana hati harian dalam satu piksel warna** (versi `1.0`).

MoodPixel adalah aplikasi web pelacak suasana hati harian berbasis kisi piksel bulanan. Pengguna mencatat satu suasana hati per hari dengan catatan mikro opsional maksimal 140 karakter, dan seluruh data disimpan secara lokal di `localStorage` browser tanpa backend atau build step.

## Fitur Utama (`FR-01` – `FR-13`)

- **Kalender Piksel Bulanan:** Menampilkan satu bulan penuh dengan awal minggu Senin (`SEN`–`MIN`), penanda hari ini di header dan ubin kalender, serta navigasi bulan sebelumnya, berikutnya, dan pintasan **Hari Ini**.
- **Pencatatan Harian Cepat:** Pilih satu dari 5 suasana hati tetap (`Sangat Senang`, `Tenang / Baik`, `Biasa Saja`, `Lelah`, `Stres / Sedih`), tambahkan catatan opsional, ubah entri yang ada tanpa duplikasi, atau hapus entri.
- **Pratinjau Detail Hari:** Mengarahkan kursor, memfokuskan via keyboard, atau mengetuk piksel terisi menampilkan tanggal lengkap, label suasana hati dalam teks, dan catatan singkat.
- **Validasi Ganda (UI & Logika):** Batas keras **140 karakter** catatan (dengan penghitung langsung) dan larangan pengisian **tanggal masa depan** ditegakkan baik di antarmuka maupun di lapisan logika murni.
- **Persistensi Lokal & Data Demo:** Tersimpan di `localStorage` di bawah kunci `moodpixel_entries_v1`, dilengkapi tombol **Reset Demo Data** untuk mengembalikan contoh data demo secara manual.

## Menjalankan Aplikasi

1. Buka [index.html](index.html) langsung di browser, atau jalankan server statis apa saja di direktori root repositori, misalnya:
   ```powershell
   npx serve .
   ```
2. Aplikasi berjalan sepenuhnya di sisi klien dan tetap berfungsi saat offline.

## Pengujian & Pemeriksaan Sintaks

Pastikan Node.js (`>= 20`) terpasang, lalu jalankan:

```powershell
node --check app.js
npm test
```

## Struktur Berkas

```text
moodpixel-web/
├── .github/workflows/
│   ├── ci.yml          # CI otomatis pada push & pull request ke main
│   └── deploy.yml      # Deploy otomatis ke GitHub Pages
├── docs/
│   ├── PRD.md          # Dokumen kebutuhan produk
│   ├── FR.md           # Daftar kebutuhan fungsional (FR-01 – FR-13)
│   ├── DESIGN.md       # Spesifikasi sistem desain & token visual
│   └── RULES.md        # Aturan dan batasan pengembangan
├── tests/
│   └── mood.test.js    # Unit test logika murni MoodPixel
├── AGENTS.md           # Panduan kerja repositori untuk AI agent
├── index.html          # Struktur HTML semantik 2-kolom Bento
├── style.css           # Sistem desain Vanilla CSS
├── app.js              # Logika murni (teruji unit test) & pengontrol DOM
└── package.json        # Skrip pengujian ("node --test")
```

## Dokumentasi Spesifikasi

- [Product Requirements Document](docs/PRD.md)
- [Functional Requirements](docs/FR.md)
- [Design System](docs/DESIGN.md)
- [Development Rules](docs/RULES.md)
