# Product

<!-- impeccable:product-schema 1 -->

> Sumber kebenaran: PRD "SAHABAT YPM v1.0" (dokumen spesifikasi resmi sekolah) dan
> Technical Implementation Specification v1.0. Rekaman ini ditulis oleh sesi desain
> (subagent) dari brief tersebut tanpa wawancara langsung; fakta yang disimpulkan
> mengikuti kalimat PRD, bukan asumsi bebas.

## Platform

web

## Stack

Sudah ditetapkan PRD §6.1 dan kode existing: React 19 + TypeScript, Vite, react-router-dom,
Lucide, CSS token murni (tanpa Tailwind pada MVP — migrasi Tailwind/shadcn ditunda agar
CSP `style-src 'self'` dan ukuran bundle tetap terkendali), Firebase (Hosting, Auth,
Firestore, Functions v2, Storage). Font self-host (Plus Jakarta Sans, Inter, JetBrains Mono)
karena CSP hanya mengizinkan sumber `'self'` dan permintaan pihak ketiga melemahkan anonimitas.

## Users

- **Siswa korban/saksi** (fokus utama): melaporkan perundungan tanpa takut, biasanya dari HP,
  dalam keadaan cemas; butuh alur yang tenang, jelas, dan tidak mengintimidasi.
- **Petugas penerima / tim penanganan / Guru BK / kepala sekolah / super admin**: memeriksa,
  menilai urgensi, menindaklanjuti, dan mendampingi; bekerja dari desktop di sekolah.
- **Auditor**: melihat jejak audit sesuai izin.

## Product Purpose

Sistem aduan dan harapan anti-bullying terpadu SMK YPM 14 Sumobito: kanal pelaporan digital
yang mengutamakan anonimitas, komunikasi dua arah rahasia berbasis kode akses, dan penanganan
laporan yang terstruktur sampai tindak lanjut. Sukses = siswa berani melapor, setiap laporan
diperiksa manusia dan ditindaklanjuti, tidak ada kebocoran identitas.

## Positioning

Kerahasiaan berlapis: laporan tanpa login, kode akses kriptografis (disimpan hanya sebagai
hash), identitas sukarela dipisah ke koleksi terproteksi, dan komunikasi pelapor-petugas
yang tidak pernah membeduk identitas. Sekolah biasa membuat "kotak aduan"; SAHABAT YPM
membuat percakapan perlindungan yang terdokumentasi.

## Operating Context

- Uji coba terbatas sebelum peluncuran penuh; bukan layanan darurat 24 jam (halaman Bantuan
  wajib mengarahkan ke orang dewasa tepercaya saat bahaya langsung).
- SOP sekolah (SK penanggung jawab, SOP penerimaan sampai penghapusan data) harus sudah
  disahkan; aplikasi mendukung, tidak menggantikan, tanggung jawab sekolah.
- Status internal dipetakan ke label ramah untuk siswa (mis. `NEW` → "Laporan diterima").
- Notifikasi WhatsApp petugas hanya berisi nomor laporan + prioritas, tanpa data siswa.

## Capabilities and Constraints

- Portal siswa tanpa login: kirim laporan, simpan nomor + kode akses (tampil sekali),
  lacak status, balas pesan petugas. Bukti upload: backend belum tersedia — langkah bukti
  pada wizard menampilkan status "menyusul" yang jujur (keputusan pengguna, sesi desain ini).
- Identitas bersifat sukarela; disimpan terpisah dengan akses khusus.
- Dashboard petugas: ringkasan widget, daftar laporan dengan filter, detail kasus, ubah
  status, komunikasi (terlihat pelapor / internal), identitas sukarela (role tertentu).
  Penugasan, catatan konseling penuh, statistik/ekspor, MFA, manajemen pengguna: menyusul.
- Batasan teknis mengikat: CSP `self`, App Check, rate limiting server, default-deny rules,
  tanpa IP mentah tersimpan; anonimitas absolut tidak dijanjikan.
- Bahasa seluruh UI: Indonesia.

## Brand Commitments

- Nama: **SAHABAT YPM**; sekolah **SMK YPM 14 Sumobito**.
- Logo resmi: gambar upload pemilik (biru, siswa saling mendukung) — dipakai sebagai
  logo aplikasi, favicon, dan ikon PWA.
- Palet (diubah pemilik dari rekomendasi hijau PRD): biru utama `#0071E3` / terang
  `#0A84FF`, latar `#F3F7FD`, burgundy `#741F35` (hanya bahaya), navy `#0A1F44`.
- Tipografi: Plus Jakarta Sans (heading), Inter (body), JetBrains Mono (angka & kode).
- Nada: ramah tetap profesional, tidak menghakimi, tidak menakutkan; tanpa animasi berlebihan;
  tanpa warna merah berlebihan di halaman siswa (burgundy dipakai terkendali).
- Pesan hero (PRD §4.1): "Kamu Berhak Merasa Aman di Sekolah."

## Evidence on Hand

PRD lengkap (struktur halaman, spesifikasi fitur, status, urgensi P1–P4, threat model) dan
MVP source (`web/`, `functions/`) yang berfungsi dan logo resmi upload pemilik
(`web/public/logo.jpg`, sumber asli di `C:\Users\kromd\Downloads\Sahabat YPM_ Bersama Lawan Bullying.png`).
Tidak ada data siswa nyata; gunakan data simulasi berlabel untuk demo.

## Product Principles

1. **Anonimitas nyata, bukan janji** — rancang agar identitas tidak bocor dari sistem, dan
   jangan pernah mengklaim anonimitas absolut.
2. **Setiap laporan punya kelanjutan** — status dan komunikasi selalu terlihat oleh pelapor.
3. **Tenang mengalahkan dramatis** — keputusan desain menurunkan kecemasan, bukan menaikkan
   urgensi visual.
4. **Kejujuran sistem** — fitur yang belum ada dinyatakan jujur, tidak pernah dipalsukan.
5. **Aman secara teknis** — semua operasi sensitif lewat backend tervalidasi.

## Accessibility & Inclusion

WCAG 2.2 AA: kontras ≥4.5:1 untuk teks, target sentuh ≥44×44 px, navigasi keyboard penuh,
pembaca layar, bahasa sederhana tanpa istilah hukum yang menakutkan. Mobile-first (mayoritas
siswa memakai HP), harus lancar di jaringan/HP spesifikasi rendah.
