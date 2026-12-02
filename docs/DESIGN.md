Berikut adalah dokumen **`design.md`** yang siap disalin langsung ke repositori proyek **MoodPixel** dan digunakan sebagai referensi utama saat implementasi kode (`index.html`, `style.css`, dan `app.js`):

```markdown
# DESIGN.md — MoodPixel

## 1. Ikhtisar Produk & Arah Visual
* **Nama Aplikasi:** MoodPixel (`v1.0 • Demo`)
* **Tagline:** *"Jurnal suasana hati harian dalam satu piksel warna"*
* **Target Pengguna:** Mahasiswa dan profesional muda yang membutuhkan pencatatan emosi harian secara cepat (< 10 detik) dengan visibilitas pola bulanan dalam satu pandangan.
* **Arah Visual (*Crisp Tactile Bento*):** Terinspirasi dari matriks aktivitas **GitHub Contribution Graph** dan ketajaman struktur **Linear**. Menggunakan kanvas *off-white* terang, kartu Bento putih bersih dengan garis tepi `1px`, serta ubin piksel warna solid bertekstur taktil (*matte*). Menghindari *dark mode* penuh, gradasi neon, maupun *glassmorphism* berlebihan agar keterbacaan warna tetap akurat dan ringan di mata.
* **Bahasa Antarmuka:** Bahasa Indonesia natural untuk seluruh label UI, status, validasi, dan data demo bawaan.

---

## 2. Arsitektur Teknis & Struktur Berkas
Aplikasi berjalan sepenuhnya di sisi klien (*client-side*) tanpa autentikasi dan tanpa basis data eksternal.

```text
moodpixel-web/
├── .github/
│   └── workflows/
│       ├── ci.yml          # CI: pengujian otomatis pada setiap push dan pull request
│       └── deploy.yml      # Deploy otomatis ke GitHub Pages
├── docs/
│   ├── DESIGN.md           # Spesifikasi sistem desain & panduan komponen UI
│   ├── PRD.md              # Tujuan produk, target pengguna, ruang lingkup, & NFR
│   └── RULES.md            # Aturan dan batasan pengembangan
├── tests/
│   └── mood.test.js        # Pengujian unit untuk logika di app.js
├── .gitignore              # Daftar berkas/direktori yang diabaikan Git
├── AGENTS.md               # Panduan kerja dan konvensi repositori untuk AI agent
├── app.js                  # State management, CRUD localStorage, filter legenda, & kalkulasi statistik
├── index.html              # Struktur semantik 2-kolom Bento, CDN Tailwind CSS & Google Fonts
├── package.json            # Konfigurasi proyek & skrip pengujian ("node --test")
├── README.md               # Dokumentasi ringkas repositori
└── style.css               # Custom CSS tokens, pola arsir tanggal terkunci, & transisi tooltip
```

### Skema Penyimpanan (`localStorage`)

* **Storage Key:** `moodpixel_entries_v1`
* **Format Data (JSON Map berbasis kunci tanggal ISO `YYYY-MM-DD`):**
```json
{
  "2026-11-04": {
    "mood": "lelah",
    "note": "Kurang tidur karena begadang beresin dokumentasi teknis.",
    "updatedAt": "2026-11-04T23:15:00.000Z"
  }
}

```



---

## 3. Design Tokens

### 3.1 Palet Warna Inti

| Token CSS | Nilai Hex | Penggunaan |
| --- | --- | --- |
| `--bg-canvas` | `#F8FAFC` | Latar belakang utama *viewport* (Slate-50) |
| `--bg-surface` | `#FFFFFF` | Permukaan kartu Bento & ubin tanggal kosong (masa lalu/hari ini) |
| `--bg-surface-muted` | `#F1F5F9` | Latar ubin tanggal masa depan (*locked*) & *track* bar statistik |
| `--bg-tooltip` | `#0F172A` | Latar *popover tooltip* pratinjau cepat (Slate-900) |
| `--border-subtle` | `#E2E8F0` | Garis tepi kartu (`1px`), pembatas bagian, & tepi ubin kosong |
| `--border-focus` | `#0F172A` | Cincin fokus luar (`2px` + *offset* putih `2px`) pada tanggal terpilih & filter aktif |
| `--text-primary` | `#0F172A` | Judul utama, angka tanggal kosong, & label aktif |
| `--text-secondary` | `#64748B` | Subjudul, header hari (`SEN`–`SAB`), & label metrik |
| `--text-danger` | `#DC2626` | Header hari Minggu (`MIN`), pesan validasi galat, & aksi hapus entri |

### 3.2 Palet 5 Level Suasana Hati (*Mood Swatches*)

Seluruh ubin kalender yang terisi menggunakan teks angka tanggal dan titik indikator catatan berwarna putih solid (`#FFFFFF`).

| ID Mood | Label UI (Indonesia) | Warna Utama (`--mood-*`) | Warna Hover | Kontras & Karakter Visual |
| --- | --- | --- | --- | --- |
| `sangat_senang` | **Sangat Senang** | `#109868` (Emerald) | `#0D7F57` | Cerah, energik, hari puncak |
| `tenang` | **Tenang / Baik** | `#0284C7` (Cerulean) | `#0369A1` | Stabil, produktif, damai |
| `biasa` | **Biasa Saja** | `#D97706` (Warm Ochre) | `#B45309` | Netral, rutinitas harian standar |
| `lelah` | **Lelah** | `#6366F1` (Soft Indigo) | `#4F46E5` | Kurang tidur, energi terkuras |
| `stres` | **Stres / Sedih** | `#E11D48` (Vibrant Rose) | `#BE123C` | Tertekan, cemas, suasana hati berat |

### 3.3 Tipografi (Google Fonts)

* **Font Utama (`--font-sans`):** `Plus Jakarta Sans` (`500`, `600`, `700`)
* *Judul Aplikasi:* `22px` / `700` / `letter-spacing: -0.02em`
* *Judul Bulan (`November 2026`):* `20px` / `700` / `letter-spacing: -0.01em`
* *Eyebrow Section (`KALENDER PIKSEL`):* `11px` / `700` / `uppercase` / `letter-spacing: 0.08em`
* *Angka Tanggal Piksel:* `15px` / `700` / `font-variant-numeric: tabular-nums`


* **Font Monospace (`--font-mono`):** `JetBrains Mono` (`500`, `600`)
* Digunakan pada lencana tanggal hari ini (`Hari ini: 1 Des 2026`), penghitung karakter catatan (`68/140`), dan rasio hari terisi (`24/30 hari`) agar lebar angka tidak bergeser saat berubah.



### 3.4 Radius, Elevasi & Spasi

* **Grid Spasi Dasar:** Kelipatan `4px` (`8px`, `12px`, `16px`, `20px`, `24px`).
* **Radius Kartu Bento (`--radius-card`):** `20px` (`rounded-2xl`), padding internal `24px`.
* **Radius Ubin Piksel (`--radius-tile`):** `14px` (`rounded-xl`), rasio aspek `1:1`, jarak antar-ubin `10px`.
* **Radius Pill & Tombol:** `9999px` untuk *badge* status, *pill* filter legenda, dan ujung bar proporsi; `12px` untuk tombol aksi form (`Simpan`, `Hapus Entri`).
* **Elevasi:**
* *Kartu Bento:* Border `1px solid #E2E8F0` + bayangan halus `0 1px 2px rgba(15, 23, 42, 0.04)`.
* *Tooltip Melayang:* `0 10px 25px -5px rgba(15, 23, 42, 0.25), 0 4px 10px -6px rgba(15, 23, 42, 0.15)`.



---

## 4. Tata Letak & Responsivitas

### Desktop (`>= 1024px`) — Bento Grid 2-Kolom

* **Container Maksimal:** `1200px` terpusat dengan padding horizontal `24px`.
* **Header Bar (Full Width):** Memuat identitas merek di sisi kiri serta lencana tanggal aktif dan tombol reset di sisi kanan.
* **Grid Utama (`grid-template-columns: 1.85fr 1fr`, gap `20px`):**
* **Kolom Kiri (Utama):** Header navigasi bulan, kisi kalender piksel 7-kolom, pembatas horizontal, bilah filter legenda interaktif, dan kartu ringkasan statistik bulanan.
* **Kolom Kanan (Sidebar Persisten):** Panel **Editor Catatan Harian** yang menempel (*sticky*) agar pengguna dapat berpindah antar-tanggal dan langsung mengedit tanpa membuka modal berulang kali.



### Tablet & Mobile (`< 1024px`) — Tumpukan Vertikal

* Kolom kiri dan kanan ditumpuk menjadi 1 kolom (`1fr`).
* Ketukan (*tap*) pada ubin tanggal di layar sentuh langsung memilih tanggal tersebut, memperbarui isi **Editor Catatan Harian** di bawah kalender, dan menggulir halus (*smooth scroll*) ke panel editor jika berada di luar *viewport*.

---

## 5. Spesifikasi Komponen & State UI

### 5.1 App Header Bar

* **Kiri:**
* Ikon merek grid `2x2` berisikan 4 piksel membulat (`#0284C7`, `#F59E0B`, `#F43F5E`, `#109868`).
* Judul **MoodPixel** diikuti lencana `v1.0 • Demo` (`bg: #F1F5F9`, `text: #64748B`).
* Subjudul: `"Jurnal suasana hati harian dalam satu piksel warna"`.


* **Kanan:**
* Pill status tanggal sistem: indikator titik hijau + `"Hari ini: [DD MMM YYYY]"`.
* Tombol sekunder `"Reset Demo Data"` dengan ikon *refresh*; memicu konfirmasi ringan sebelum menimpa `localStorage` dengan data sampel awal.



### 5.2 Navigasi & Kisi Kalender Piksel (`Kalender Piksel`)

* **Bar Navigasi Bulan:**
* Eyebrow `KALENDER PIKSEL` di atas judul bulan & tahun (contoh: `November 2026`).
* Grup kontrol tersegmentasi di kanan: tombol `<` (bulan sebelumnya), `Hari Ini` (lompat ke bulan aktif sistem; nonaktif/redup jika sudah berada di bulan berjalan), dan `>` (bulan berikutnya).


* **Header Hari:** 7 kolom dimulai dari Senin (`SEN`, `SEL`, `RAB`, `KAM`, `JUM`, `SAB` berwarna `#64748B`; `MIN` berwarna `#DC2626`).
* **6 State Ubin Tanggal:**
1. **Kosong (`Empty` — Masa Lalu / Hari Ini):** Latar `#FFFFFF`, border `1px solid #E2E8F0`, angka tanggal `#0F172A`. Hover: border `#94A3B8`.
2. **Terisi Tanpa Catatan (`Logged`):** Latar warna mood solid, angka tanggal putih tebal terpusat.
3. **Terisi Dengan Catatan (`Logged + Note`):** Latar warna mood solid, angka tanggal putih, ditambah titik indikator putih (`4px x 4px`, `rounded-full`) tepat di bawah angka tanggal.
4. **Terpilih (`Selected`):** Cincin luar `2px solid #0F172A` dengan jarak *offset* putih `2px` di sekeliling ubin.
5. **Masa Depan (`Future / Locked`):** Latar `#F1F5F9` dengan pola garis diagonal tipis (`repeating-linear-gradient(45deg, ...)`), opasitas angka `40%`, `cursor: not-allowed`, tidak dapat diklik.
6. **Redup karena Filter (`Dimmed`):** Opasitas `25%` (`opacity-25 transition-opacity`) ketika pengguna mengaktifkan filter salah satu warna mood di legenda.



### 5.3 Quick-Preview Hover Tooltip

* Muncul saat kursor diarahkan (*hover*) ke ubin tanggal yang sudah terisi (`Logged`).
* **Struktur Visual:** Kartu mengambang gelap (`#0F172A`, `rounded-xl`, `max-width: 260px`) dengan panah kecil mengarah ke ubin:
* Baris atas: Tanggal lengkap di kiri (contoh: `Rabu, 4 November 2026`) + *badge* mood di kanan (titik warna indigo + teks `Lelah`).
* Baris bawah: Teks catatan mikro dalam tanda kutip putih (contoh: `"Kurang tidur karena begadang beresin dokumentasi teknis."`). Jika entri tidak memiliki catatan teks, tampilkan keterangan redup *"Tidak ada catatan singkat"*.



### 5.4 Panel Editor Catatan Harian (Kolom Kanan)

* **Header Panel:** Eyebrow `CATATAN HARIAN` dan judul tanggal aktif lengkap (contoh: `Sabtu, 7 November 2026`).
* **Pemilih Suasana Hati (`Pilih Suasana Hati`):**
* 5 tombol pilihan interaktif dengan bulatan warna dan label bahasa Indonesia.
* *State Aktif:* Border & cincin fokus `#0F172A`, latar lembut sesuai warna mood terkait.


* **Input Catatan Mikro (`Catatan Singkat (Opsional)`):**
* Elemen `<textarea>` 3 baris dengan `maxlength="140"` dan *placeholder* `"Tulis momen singkat hari ini..."`.
* Penghitung karakter monospace di pojok kanan bawah (`0/140`), berubah warna menjadi `#D97706` saat mencapai `>= 120` karakter.


* **Validasi Inline:** Jika tombol `Simpan` ditekan tanpa memilih salah satu mood, tampilkan pesan peringatan merah (`#DC2626`) di atas tombol: *"Pilih salah satu suasana hati terlebih dahulu."*
* **Footer Aksi:**
* Tombol utama `Simpan` (`w-full`, `bg: #0F172A`, `text: #FFFFFF`).
* Tombol sekunder `Hapus Entri` (`w-full`, teks `#DC2626`, border lembut `#FECDD3`) — hanya ditampilkan apabila tanggal aktif sudah memiliki data tersimpan (*Edit Mode*).



### 5.5 Legenda Filter Interaktif & Ringkasan Bulan Ini

* **Legenda Filter (`Filter Suasana Hati`):**
* 5 *pill* tombol berisi titik warna + nama mood.
* Mengklik satu *pill* mengaktifkan mode filter tunggal (meredupkan ubin lain menjadi `25%` dan memunculkan tombol kecil `Reset Filter`); mengklik ulang *pill* yang sama mengembalikan tampilan semua piksel.


* **Ringkasan Bulan Ini:**
* Dua kartu metrik mini berdampingan:
1. **Total Hari Terisi:** Menampilkan rasio monospace (contoh: `24/30 hari`).
2. **Mood Dominan:** Menampilkan ikon warna + nama mood terbanyak pada bulan yang sedang dilihat (atau `-` jika bulan masih kosong).


* **Bar Proporsi Horizontal:** Bilah tinggi `10px` (`rounded-full`, `overflow-hidden`) yang membagi segmen warna sesuai persentase kemunculan tiap mood pada bulan aktif.



```

```