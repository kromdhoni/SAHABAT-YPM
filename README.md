# SAHABAT YPM — MVP starter

Aplikasi pelaporan anti-bullying untuk SMK YPM 14 Sumobito. Stack:
- React + TypeScript + Vite
- Firebase Hosting, Authentication, Firestore, Storage, Cloud Functions v2
- Admin-only authenticated API
- Public anonymous reporting and case tracking through backend endpoints

## Penting sebelum digunakan
Ini adalah **starter implementasi MVP**, bukan sistem yang sudah diaudit atau siap menerima laporan nyata. Fitur upload bukti, layar detail/penugasan kasus lengkap, dashboard statistik, ekspor, manajemen pengguna, dan alur MFA petugas masih perlu diselesaikan sebelum rilis produksi. Jangan publikasikan ke siswa sebelum:
1. mengisi konfigurasi Firebase dan secrets;
2. mengaktifkan MFA untuk seluruh akun petugas;
3. meninjau SOP, kebijakan privasi, retensi, dan penanggung jawab sekolah;
4. menguji Rules, App Check, rate limiting, upload, backup/restore, dan akses lintas-role;
5. menghubungkan penyedia WhatsApp Business Platform resmi;
6. melakukan uji penetrasi dan UAT terbatas.

## Struktur
- `web/` — portal siswa dan dashboard petugas
- `functions/` — API server-side
- `firestore.rules`, `storage.rules` — default deny
- `firebase.json` — konfigurasi hosting/functions/firestore/storage

## Persiapan
Gunakan Node.js LTS yang didukung Firebase CLI, npm, dan Firebase CLI terbaru.
```bash
npm install
cd web && npm install
cd ../functions && npm install
```
Buat Firebase project khusus, aktifkan Firestore, Storage, Authentication (Email/Password), App Check (reCAPTCHA Enterprise untuk web), dan Functions.
```bash
firebase login
firebase use --add
```
Salin `web/.env.example` menjadi `web/.env.local`, isi konfigurasi Firebase.
Deploy rules dan hosting setelah build:
```bash
cd web && npm run build
cd ..
firebase deploy --only firestore:rules,storage,hosting,functions
```

Set `ALLOWED_ORIGINS` in the Functions runtime environment to the exact approved Firebase Hosting origin(s), comma-separated, for example the production `https://PROJECT_ID.web.app` and `https://PROJECT_ID.firebaseapp.com` origins. Do not use `*`.

## Secrets Functions
Atur secrets melalui Firebase CLI:
```bash
firebase functions:secrets:set REPORT_CODE_PEPPER
firebase functions:secrets:set WHATSAPP_API_URL
firebase functions:secrets:set WHATSAPP_API_TOKEN
firebase functions:secrets:set WHATSAPP_SENDER_ID
firebase functions:secrets:set WHATSAPP_RECIPIENTS
```
`REPORT_CODE_PEPPER`: rahasia acak panjang (minimal 32 byte).
WhatsApp values harus berasal dari provider WhatsApp Business Platform resmi yang telah disetujui sekolah. `WHATSAPP_API_URL` dan payload pada `notifyWhatsApp()` perlu disesuaikan dengan dokumentasi provider. Jangan gunakan gateway tidak resmi.

## Bootstrap akun petugas
1. Buat akun petugas melalui Firebase Authentication Console.
2. Jalankan skrip admin tepercaya dari lingkungan lokal yang memiliki akses Admin SDK untuk memberi custom claims `role` dan `active`.
3. Role yang dikenali: `SUPER_ADMIN`, `HEADMASTER`, `COORDINATOR`, `OFFICER`, `COUNSELOR`, `AUDITOR`.
4. Jangan pernah membuat endpoint publik untuk menaikkan role.

Contoh bootstrap (jalankan lokal, jangan deploy sebagai endpoint):
```ts
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
initializeApp({ credential: applicationDefault() });
await getAuth().setCustomUserClaims("FIREBASE_UID", { role: "SUPER_ADMIN", active: true });
```

## WhatsApp
Notifikasi hanya berisi nomor kasus internal yang tidak mengungkap identitas/kronologi, prioritas, dan tautan dashboard. Tidak ada kode rahasia atau data siswa. Implementasi provider-specific wajib ditinjau dan diuji sebelum produksi.

## Privasi dan anonimitas
Aplikasi tidak meminta login untuk melapor. Backend tidak menyimpan IP mentah; contoh API membuat fingerprint sementara berbasis HMAC untuk rate-limit. Namun penyedia hosting, CDN, browser, jaringan, atau layanan pihak ketiga mungkin memiliki log sendiri. Konfigurasi log harus diperiksa dan anonimitas absolut tidak boleh dijanjikan.
