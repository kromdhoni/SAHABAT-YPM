// Buat akun petugas SAHABAT YPM + daftarkan ke direktori `users` (untuk penugasan kasus).
//
// Prasyarat: sudah `firebase login` (token CLI dipakai sebagai otorisasi admin).
// Penggunaan:
//   node scripts/create-staff.mjs <email> <ROLE> [nama tampilan]
//   node scripts/create-staff.mjs <email> <ROLE> [nama tampilan] --existing-uid=<uid>
// Role: SUPER_ADMIN | HEADMASTER | COORDINATOR | OFFICER | COUNSELOR | AUDITOR
// Password akun baru dibuat acak dan dicetak sekali — simpan di tempat aman, jangan commit.
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const PROJECT = process.env.FIREBASE_PROJECT || "sahabat-ypm";
const ROLES = ["SUPER_ADMIN", "HEADMASTER", "COORDINATOR", "OFFICER", "COUNSELOR", "AUDITOR"];
const [email, role, ...rest] = process.argv.slice(2);
const existingUidArg = rest.find((a) => a.startsWith("--existing-uid="))?.split("=")[1];
const displayName = rest.filter((a) => !a.startsWith("--")).join(" ") || "Petugas SAHABAT YPM";
if (!email || !ROLES.includes(role)) {
  console.error("Penggunaan: node scripts/create-staff.mjs <email> <ROLE> [nama] [--existing-uid=<uid>]");
  console.error("ROLE:", ROLES.join(" | "));
  process.exit(1);
}

// --- Client OAuth milik Firebase CLI: dibaca dari instalasi lokal, fallback env ---
function cliOAuth() {
  const candidates = [
    process.env.APPDATA && join(process.env.APPDATA, "npm/node_modules/firebase-tools/lib/api.js"),
    join(homedir(), "AppData/Roaming/npm/node_modules/firebase-tools/lib/api.js"),
    "/usr/local/lib/node_modules/firebase-tools/lib/api.js",
    join(homedir(), ".npm-global/lib/node_modules/firebase-tools/lib/api.js"),
  ].filter(Boolean);
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    const src = readFileSync(p, "utf8");
    const id = /FIREBASE_CLIENT_ID",\s*"([^"]+)"/.exec(src)?.[1];
    const secret = /FIREBASE_CLIENT_SECRET",\s*"([^"]+)"/.exec(src)?.[1];
    if (id && secret) return { id, secret };
  }
  if (process.env.FIREBASE_CLIENT_ID && process.env.FIREBASE_CLIENT_SECRET) {
    return { id: process.env.FIREBASE_CLIENT_ID, secret: process.env.FIREBASE_CLIENT_SECRET };
  }
  throw new Error("Kredensial OAuth Firebase CLI tidak ditemukan. Jalankan dari mesin yang sudah firebase login.");
}

// --- Access token dari refresh token sesi CLI ---
const toolsPath = join(homedir(), ".config/configstore/firebase-tools.json");
const tools = JSON.parse(readFileSync(toolsPath, "utf8"));
const { id: clientId, secret: clientSecret } = cliOAuth();
const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: tools.tokens.refresh_token,
    client_id: clientId,
    client_secret: clientSecret,
  }),
});
const tokenJson = await tokenRes.json();
if (!tokenRes.ok) throw new Error("Refresh token gagal: " + JSON.stringify(tokenJson).slice(0, 300));
const accessToken = tokenJson.access_token;
const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` };

// --- Buat akun (kecuali mode existing) ---
let localId = existingUidArg || null;
let generatedPassword = null;
if (!localId) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#%";
  const buf = randomBytes(64);
  generatedPassword = Array.from({ length: 20 }, (_, i) => alphabet[buf[i] % alphabet.length]).join("");
  const createRes = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ email, password: generatedPassword, emailVerified: false, displayName }),
  });
  const created = await createRes.json();
  if (!createRes.ok) throw new Error("Buat akun gagal: " + JSON.stringify(created).slice(0, 400));
  localId = created.localId;
  console.log("Akun dibuat:", localId);
} else {
  console.log("Memakai UID existing:", localId);
}

// --- Set custom claims ---
const updRes = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
  method: "POST",
  headers: authHeaders,
  body: JSON.stringify({ localId, customAttributes: JSON.stringify({ role, active: true }) }),
});
const updJson = await updRes.json();
if (!updRes.ok) throw new Error("Set claims gagal: " + JSON.stringify(updJson).slice(0, 400));
console.log("Claims terpasang:", updJson.customAttributes);

// --- Daftarkan ke direktori users/{uid} via Firestore REST ---
const nowIso = new Date().toISOString();
const docBody = {
  fields: {
    email: { stringValue: email },
    displayName: { stringValue: displayName },
    role: { stringValue: role },
    active: { booleanValue: true },
    updatedAt: { timestampValue: nowIso },
  },
};
const fsRes = await fetch(
  `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${localId}`,
  { method: "PATCH", headers: authHeaders, body: JSON.stringify(docBody) }
);
const fsJson = await fsRes.json();
if (!fsRes.ok) throw new Error("Tulis users gagal: " + JSON.stringify(fsJson).slice(0, 400));
console.log("Direktori users terdaftar:", fsJson.name);

console.log("=== SELESAI ===");
console.log("EMAIL   :", email);
console.log("ROLE    :", role);
console.log("UID     :", localId);
if (generatedPassword) console.log("PASSWORD:", generatedPassword, "(simpan sekarang, tidak ditampilkan lagi)");
else console.log("PASSWORD: (akun existing — tidak diubah skrip ini)");
