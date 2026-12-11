# SAHABAT YPM — desain (tercatat dari build)

Dokumen ini menggambarkan dunia visual yang sudah dibangun pada sesi ini, untuk
jaga konsistensi di sesi selanjutnya. Sumber kebenaran: PRODUCT.md +
PRD §5 (identitas visual) dan surface-brief-portal.md.

## Dunia (own-world)

**Permukaan:** kertas kebiruan `#F3F7FD` sebagai latar utama, kartu putih
`#FFFFFF` dengan rambut 1px `#DCE7F5`, bayangan lembut dengan offset + blur
(`--shadow-1`, `--shadow-2`). Tinta utama `#132A4A`, sekunder `#42566F`, redup
`#5F7694`. Biru logo/iOS `#0071E3` = warna aksi tunggal (tombol primer, field aktif,
progres, konfirmasi), biru terang `#0A84FF`/`#12A5FF` untuk aksen di atas navy.
Burgundy `#741F35` dibatasi pada penanda rahasia / status darurat / peringatan.
Navy `#0A1F44` untuk panel admin dan area gelap. Logo resmi (gambar upload
pemilik, `/logo.jpg`) menggantikan mark generik di header, footer, hero, favicon,
dan ikon PWA.

**Tipografi:** Plus Jakarta Sans (display/heading), Inter (body),
JetBrains Mono (angka, nomor laporan, kode akses, label kecil huruf besar).
Semua font self-host di `/fonts` karena CSP `style-src 'self'` dan privasi
pelapor — tidak ada permintaan pihak ketiga.

**Skala:** display clamp hingga 3.9rem; heading hingga 2.45rem; body 1rem;
small 0.9063rem; micro 0.8125rem. Ukuran target sentuh ≥ 44px (tombol min
44×44, field 48px). Radius 9/13/18px konsisten.

**Gerak:** satu momen — animasi naik lembut (`rise`, 460ms, cubic-bezier
0.22, 0.61, 0.21, 1) untuk hero, tanda terima, dan transisi langkah wizard.
Kontrol memakai ease-out quint `--ease-settle` (tanpa pantulan). Hormati
`prefers-reduced-motion`.

**Liquid glass:** diterapkan dengan CSS (bukan WebGL): `backdrop-filter`
blur+saturate, kilau specular tepi atas (`inset` shadow + gradien atas),
sapuan kilau saat hover tombol, dan gradien biru berlapis pada tombol primer.
Kit WebGL `bilalgursen/liquid-glass` sengaja **tidak** dipakai: mensyaratkan
Tailwind v4 + `@ui-sdk/*` beta, berukuran besar, dan bertentangan dengan
target performa HP murah serta batas "tanpa animasi berlebihan" PRD §5.2.

**Anti-pattern yang ditolak (craft-floor ban):** tidak ada eyebrow/label di
atas heading, tidak ada kartu ikon seragam sebagai struktur halaman, tidak ada
hero-metric template, tidak ada teks gradien, tidak ada border-left warna,
tidak ada monospace sebagai kostum, tidak ada border-radius kotak halus sebagai
ganti konten.

## Struktur halaman (§5.3)

`/` beranda: hero dengan pesan perlindungan, tombol Laporkan sekarang + Cek
laporan, strip janji kerahasiaan (tiga lapis), cara melapor empat langkah,
tiga lapis anonimitas, jenis perundungan, edukasi, bantuan segera.
`/lapor`: wizard 8 langkah (jenis laporan → kategori → waktu/lokasi → kronologi
→ pihak terkait → bukti [menyusul] → identitas → konfirmasi), progres bar,
tanda terima dengan nomor + kode tampil sekali.
`/cek-laporan`: formulir nomor + kode, hasil dengan status, garis waktu,
pesan petugas, balas pesan.
`/edukasi`, `/tentang`, `/privasi`, `/bantuan`: halaman baca (Read mode),
daftar isi, konten PRD.
`/admin/*`: login petugas, dashboard (strip statistik + tabel terfilter),
detail kasus (tab: kejadian, komunikasi, identitas sukarela, catatan internal,
tindak lanjut).

## Aksesibilitas

Skip link, `:focus-visible` ring, themed scrollbar/selection/caret, Warna
kontras ≥4.5:1 teks dan ≥3:1 besar, navigasi keyboard penuh pada tab/tombol,
`aria-*` pada wizard, progres, dan tabs admin.

## Catatan implementasi

- CSP (firebase.json): `'self'` untuk style/script/img; `connect-src` Firebase.
- API melalui `/api/*` di Cloud Functions; portal siswa tanpa login, pelacakan
  terproteksi kode rahasia (hash).
- PWA: `manifest.webmanifest` + `/sw.js` (shell publik di-cache; API dan font
  tidak pernah di-cache; data laporan tidak boleh offline).
