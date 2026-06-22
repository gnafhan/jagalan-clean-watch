# Jagalan Clean Watch

> Media peringatan visual berbasis QR untuk titik rawan pembuangan sampah.
> Program KKN-PPM UGM — Padukuhan Jagalan.

Static site, mobile-first. Saat warga scan QR di banner lokasi, mereka langsung
melihat tampilan "deteksi aktivitas" gaya CCTV: frame POV besar, bounding box
+ label tersamarkan (Ghi***, AB **** XX), timestamp, dan pesan tegas larangan
membuang sampah di titik tersebut.

## Stack

- Vanilla **HTML + CSS + JS** (zero build step, zero runtime deps)
- 6 placeholder CCTV scenes sebagai SVG inline (~6KB each)
- Total page weight target **< 200KB** (gzipped) — aman untuk QR mobile.
- Mengikuti aesthetic `industrial-brutalist-ui` (Tactical Telemetry mode) +
  prinsip restraint dari `minimalist-ui` skill.

## Struktur

```
jagalan-clean-watch/
├── index.html       # markup, semantic, dengan <noscript> fallback
├── styles.css       # tactical telemetry palette, scan + grain effects
├── script.js        # 2-day rotation, masked labels, bounding box positioning
├── assets/
│   ├── cctv-01.svg  # 6 scene placeholder (alley, jalan, pojok, dll)
│   ├── cctv-02.svg
│   ├── cctv-03.svg
│   ├── cctv-04.svg
│   ├── cctv-05.svg
│   └── cctv-06.svg
└── README.md
```

## Cara coba lokal

```bash
cd jagalan-clean-watch
python3 -m http.server 8000
# buka http://localhost:8000
```

## Cara ganti gambar dengan foto asli

Format SVG bisa langsung diganti `.jpg`/`.webp` — tinggal:

1. Taruh 6 foto di `assets/` dengan nama `cctv-01.jpg` … `cctv-06.jpg`.
2. Edit `script.js`, ubah `image: 'assets/cctv-${pad2(i+1)}.svg'` → `.jpg`.
3. Pastikan **wajah & plat nomor di-blur** sebelum upload (PRD §9 Privasi).
4. Edit array `BOXES_BY_INDEX` di `script.js` untuk reposisi bounding box per gambar
   (left, top, width, height dalam %).

## Deploy

Cocok untuk static hosting:

- **Vercel:** drop folder, auto-deploy.
- **Netlify:** drag-drop ke dashboard.
- **GitHub Pages:** push ke branch `gh-pages`.
- **Cloudflare Pages:** connect repo.

Setelah live, generate QR dari URL final → cetak di banner.

## Konfigurasi rotasi

`script.js` line 18-21:

```js
const PROGRAM_START   = '2026-06-22';   // tanggal awal program
const ROTATION_PERIOD = 2;              // ganti gambar tiap N hari
const TOTAL_IMAGES    = 6;
```

Formula: `index = floor(daysSinceStart / 2) % 6`

## Privasi & batasan

- Tidak menggunakan kata "live streaming", "tertangkap", atau "pelaku".
- Label subjek selalu masked (`Ghi***`, `AB **** XX`) — tidak menampilkan
  identitas personal walaupun gambar real diunggah.
- Tidak ada peta presisi, tidak ada nama warga, tidak ada plat lengkap.
- Disclaimer tampil di footer.
- Compliant dengan UU PDP (data pribadi tidak dipublikasikan).

## Acceptance check

- [x] Halaman bisa dibuka tanpa login.
- [x] First screen mobile = frame deteksi + heading + badge dalam viewport pertama.
- [x] Frame menampilkan bounding box dengan label tersamarkan.
- [x] Gambar utama + jam deteksi rotate per 2 hari (lihat `stat-cycle`).
- [x] Tidak ada copy "live streaming" / "tertangkap" / identitas personal.
- [x] Disclaimer privasi di footer.
- [x] Riwayat visual 6 item.
- [x] Static-deployable (no backend, no build).
- [x] Responsive (390px / 768px / 1440px tested).
- [x] `<noscript>` fallback dengan pesan utama.

## Update reasoning

Konsep "minimalis" PRD di-translate jadi: **dark utilitarian dashboard** dengan
restraint warna (cuma 4: hitam, putih off-white, merah bahaya, hijau phosphor),
satu tipografi macro (Archivo Black) + satu mono (JetBrains Mono), 90° corners
tanpa rounded apapun, spasi vertikal generous antar zona. Gak ada gradient,
gak ada drop shadow lembut, gak ada decorative elements yang ga punya purpose
informasional. Yang membuat "kaget"-nya bukan visual noise, tapi clarity dari
elemen yang sengaja dipilih: bounding box merah, label terdokumentasi, scan
beam vertikal, dan teks H1 yang besar tegas.
