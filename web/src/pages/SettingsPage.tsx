import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CircleAlert,
  CircleCheck,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from "firebase/auth";
import { auth } from "../firebase";
import { AdminShell } from "../components/Layout";
import { ROLE_LABELS, currentStaff, type Staff } from "../lib/staff";

function friendlyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Password yang kamu masukkan salah. Periksa kembali lalu coba lagi.";
    case "auth/requires-recent-login":
      return "Sesi ini sudah terlalu lama. Masukkan password terakhir untuk melanjutkan.";
    case "auth/weak-password":
      return "Password terlalu lemah. Gunakan minimal 8 karakter (campur huruf dan angka lebih baik).";
    case "auth/email-already-in-use":
      return "Email ini sudah digunakan akun lain. Gunakan email lain.";
    case "auth/invalid-email":
      return "Format email tidak valid. Periksa kembali penulisan email.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
    case "auth/network-request-failed":
      return "Koneksi jaringan bermasalah. Periksa internetmu lalu coba lagi.";
    case "auth/user-mismatch":
      return "Akun tidak cocok dengan kredensial yang dimasukkan.";
    default:
      return "Perubahan gagal diproses. Silakan coba lagi" + (code ? ` (${code}).` : ".");
  }
}

async function reauth(password: string) {
  const user = auth.currentUser;
  if (!user?.email) throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
  const cred = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, cred);
}

export default function SettingsPage() {
  const nav = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Profil
  const [displayName, setDisplayName] = useState("");
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState("");
  const [nameErr, setNameErr] = useState("");

  // Email
  const [newEmail, setNewEmail] = useState("");
  const [emailPw, setEmailPw] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState("");
  const [emailErr, setEmailErr] = useState("");

  // Password
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  // Hapus akun (zona bahaya)
  const [delConfirm, setDelConfirm] = useState("");
  const [delPw, setDelPw] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState("");

  const user = auth.currentUser;
  const providers = user?.providerData.map((p) => p.providerId) ?? [];
  const isPasswordProvider = providers.includes("password");
  const isSuperAdmin = staff?.role === "SUPER_ADMIN";

  useEffect(() => {
    currentStaff().then(async (s) => {
      if (!s) {
        nav("/admin/login", { replace: true });
        return;
      }
      setStaff(s);
      const u = auth.currentUser;
      if (u) {
        try {
          await u.reload();
        } catch {
          /* abaikan — data terakhir tetap ditampilkan */
        }
        setDisplayName(u.displayName ?? "");
      }
      setLoadingUser(false);
    });
  }, [nav]);

  async function saveProfile() {
    const u = auth.currentUser;
    if (!u) return;
    setNameBusy(true);
    setNameErr("");
    setNameMsg("");
    try {
      await updateProfile(u, { displayName: displayName.trim() || null });
      await u.reload();
      setNameMsg("Nama tampilan berhasil disimpan.");
    } catch (e) {
      setNameErr(friendlyError(e));
    } finally {
      setNameBusy(false);
    }
  }

  async function changeEmail() {
    const u = auth.currentUser;
    if (!u) return;
    setEmailBusy(true);
    setEmailErr("");
    setEmailMsg("");
    try {
      const target = newEmail.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(target)) throw Object.assign(new Error("invalid"), { code: "auth/invalid-email" });
      if (target === u.email?.toLowerCase()) throw new Error("Email baru sama dengan email saat ini.");
      await reauth(emailPw);
      await verifyBeforeUpdateEmail(u, target);
      setEmailPw("");
      setEmailMsg(
        `Tautan verifikasi dikirim ke ${target}. Email lamamu tetap berlaku untuk masuk sampai email baru terverifikasi lewat tautan itu.`
      );
    } catch (e) {
      setEmailErr(e instanceof Error && (e as { code?: string }).code ? friendlyError(e) : (e as Error).message);
    } finally {
      setEmailBusy(false);
    }
  }

  async function changePassword() {
    const u = auth.currentUser;
    if (!u) return;
    setPwBusy(true);
    setPwErr("");
    setPwMsg("");
    try {
      if (newPw.length < 8) throw Object.assign(new Error("weak"), { code: "auth/weak-password" });
      if (newPw !== confirmPw) throw new Error("Password baru dan konfirmasi tidak sama.");
      if (newPw === oldPw) throw new Error("Password baru tidak boleh sama dengan password lama.");
      await reauth(oldPw);
      await updatePassword(u, newPw);
      setOldPw("");
      setNewPw("");
      setConfirmPw("");
      setPwMsg(
        "Password berhasil diubah. Demi keamanan, sesi di perangkat lain akan tidak berlaku setelah tokennya kedaluwarsa — keluar manual dari perangkat lain bila perlu."
      );
    } catch (e) {
      setPwErr(e instanceof Error && (e as { code?: string }).code ? friendlyError(e) : (e as Error).message);
    } finally {
      setPwBusy(false);
    }
  }

  async function refreshSession() {
    const u = auth.currentUser;
    if (!u) return;
    await u.getIdToken(true);
    await u.reload();
    setDisplayName(u.displayName ?? "");
    if (staff) setStaff({ ...staff, displayName: u.displayName ?? "" });
  }

  async function deleteMyAccount() {
    const u = auth.currentUser;
    if (!u) return;
    setDelBusy(true);
    setDelErr("");
    try {
      if (delConfirm.trim().toLowerCase() !== (u.email ?? "").toLowerCase())
        throw new Error("Ketik email akunmu dengan benar untuk mengonfirmasi penghapusan.");
      await reauth(delPw);
      await deleteUser(u);
      nav("/admin/login", { replace: true });
    } catch (e) {
      setDelErr(e instanceof Error && (e as { code?: string }).code ? friendlyError(e) : (e as Error).message);
      setDelBusy(false);
    }
  }

  const fmtMeta = (t?: string | null) =>
    t ? new Date(t).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <AdminShell email={staff?.email ?? ""} role={staff ? ROLE_LABELS[staff.role] : undefined}>
      <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
        <h1>Pengaturan akun</h1>
        <p className="lede">
          Kelola profil, email, dan keamanan akun petugas milikmu. Perubahan sensitif selalu
          meminta password terakhir.
        </p>
      </div>

      {loadingUser && <p className="ink-3 small">Memuat pengaturan…</p>}

      {/* ---------- Profil ---------- */}
      <section className="panel step-panel" aria-labelledby="profil-judul">
        <h2 id="profil-judul">
          <UserRound size={18} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 8 }} />
          Profil
        </h2>
        <p className="step-lede">Nama ini tersimpan pada akunmu dan dapat dilihat saat sesi dimuat ulang.</p>
        <label className="field">
          <span>Nama tampilan</span>
          <input
            className="input"
            type="text"
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Contoh: Ibu Sari — Guru BK"
            autoComplete="name"
          />
        </label>
        {nameErr && (
          <p className="form-alert" role="alert">
            <CircleAlert size={16} aria-hidden="true" /> {nameErr}
          </p>
        )}
        {nameMsg && (
          <p className="form-alert" role="status" style={{ background: "var(--blue-soft)", borderColor: "var(--line-2)", color: "var(--blue-deep)" }}>
            <CircleCheck size={16} aria-hidden="true" /> {nameMsg}
          </p>
        )}
        <button className="btn btn-primary mt-s4" disabled={nameBusy} onClick={saveProfile}>
          {nameBusy ? "Menyimpan…" : "Simpan nama"}
        </button>

        <hr className="hairline" />
        <h3 style={{ fontSize: "var(--fs-h3)" }}>
          <Mail size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 8 }} />
          Ganti email masuk
        </h3>
        <p className="micro ink-3" style={{ marginTop: 4 }}>
          Saat ini masuk dengan <b className="mono">{user?.email}</b>. Email baru hanya aktif
          setelah kamu memverifikasinya lewat tautan yang dikirim ke email baru.
        </p>
        {!isPasswordProvider ? (
          <p className="hint mt-s3">Akun ini masuk lewat penyedia lain (mis. Google) — email dikelola penyedia tersebut.</p>
        ) : (
          <>
            <label className="field">
              <span>Email baru</span>
              <input
                className="input"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="email.baru@sekolah.sch.id"
                autoComplete="email"
              />
            </label>
            <label className="field">
              <span>Password terakhir</span>
              <input
                className="input"
                type="password"
                value={emailPw}
                onChange={(e) => setEmailPw(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            {emailErr && (
              <p className="form-alert" role="alert">
                <CircleAlert size={16} aria-hidden="true" /> {emailErr}
              </p>
            )}
            {emailMsg && (
              <p className="form-alert" role="status" style={{ background: "var(--blue-soft)", borderColor: "var(--line-2)", color: "var(--blue-deep)" }}>
                <CircleCheck size={16} aria-hidden="true" /> {emailMsg}
              </p>
            )}
            <button
              className="btn btn-secondary mt-s4"
              disabled={emailBusy || !newEmail.trim() || !emailPw}
              onClick={changeEmail}
            >
              {emailBusy ? "Memproses…" : "Kirim verifikasi ke email baru"}
            </button>
          </>
        )}
      </section>

      {/* ---------- Keamanan / password ---------- */}
      <section className="panel step-panel section-gap" aria-labelledby="keamanan-judul">
        <h2 id="keamanan-judul">
          <KeyRound size={18} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 8 }} />
          Keamanan — ganti password
        </h2>
        {!isPasswordProvider ? (
          <p className="step-lede">
            Akun ini tidak menggunakan password aplikasi (masuk lewat penyedia lain), jadi
            password dikelola di penyedia tersebut. Kamu tetap dapat keluar dari sesi ini kapan
            saja lewat tombol di bawah.
          </p>
        ) : (
          <>
            <p className="step-lede">
              Gunakan minimal 8 karakter. Perubahan hanya berlaku untuk akunmu dan dicatat
              sistem autentikasi.
            </p>
            <label className="field">
              <span>Password lama</span>
              <input
                className="input"
                type="password"
                value={oldPw}
                onChange={(e) => setOldPw(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <label className="field">
              <span>Password baru</span>
              <input
                className="input"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                autoComplete="new-password"
              />
              <span className="hint">{newPw.length}/8 karakter minimal.</span>
            </label>
            <label className="field">
              <span>Ulangi password baru</span>
              <input
                className="input"
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                autoComplete="new-password"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && oldPw && newPw.length >= 8 && newPw === confirmPw) changePassword();
                }}
              />
              {confirmPw && newPw !== confirmPw && <span className="field-error">Konfirmasi belum sama dengan password baru.</span>}
            </label>
            {pwErr && (
              <p className="form-alert" role="alert">
                <CircleAlert size={16} aria-hidden="true" /> {pwErr}
              </p>
            )}
            {pwMsg && (
              <p className="form-alert" role="status" style={{ background: "var(--blue-soft)", borderColor: "var(--line-2)", color: "var(--blue-deep)" }}>
                <CircleCheck size={16} aria-hidden="true" /> {pwMsg}
              </p>
            )}
            <button
              className="btn btn-primary mt-s4"
              disabled={pwBusy || !oldPw || newPw.length < 8 || newPw !== confirmPw}
              onClick={changePassword}
            >
              {pwBusy ? "Memproses…" : "Ubah password"}
            </button>
          </>
        )}
      </section>

      {/* ---------- Sesi & info akun ---------- */}
      <section className="panel step-panel section-gap" aria-labelledby="sesi-judul">
        <h2 id="sesi-judul">Sesi &amp; informasi akun</h2>
        <dl className="kv mt-s3">
          <div>
            <dt>Email</dt>
            <dd className="mono">{user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt>Nama tampilan</dt>
            <dd>{user?.displayName || "—"}</dd>
          </div>
          <div>
            <dt>Peran</dt>
            <dd>{staff ? `${ROLE_LABELS[staff.role] ?? staff.role} (${staff.role})` : "—"}</dd>
          </div>
          <div>
            <dt>Metode masuk</dt>
            <dd>
              {providers
                .map((p) => (p === "password" ? "Email/Password" : p === "google.com" ? "Google" : p))
                .join(", ") || "—"}
            </dd>
          </div>
          <div>
            <dt>UID</dt>
            <dd className="mono">{user?.uid ?? "—"}</dd>
          </div>
          <div>
            <dt>Akun dibuat</dt>
            <dd>{fmtMeta(user?.metadata.creationTime)}</dd>
          </div>
          <div>
            <dt>Terakhir masuk</dt>
            <dd>{fmtMeta(user?.metadata.lastSignInTime)}</dd>
          </div>
          <div>
            <dt>Email terverifikasi</dt>
            <dd>{user?.emailVerified ? "Ya" : "Belum"}</dd>
          </div>
        </dl>
        <div className="row mt-s4">
          <button className="btn btn-secondary" onClick={refreshSession}>
            <RefreshCw size={15} aria-hidden="true" /> Muat ulang sesi
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={async () => {
              try {
                await signOut(auth);
              } finally {
                nav("/admin/login", { replace: true });
              }
            }}
          >
            <LogOut size={15} aria-hidden="true" /> Keluar dari akun ini
          </button>
        </div>
        <p className="hint" style={{ marginTop: "var(--s2)" }}>
          “Muat ulang sesi” menarik ulang token dan profil terbaru (mis. setelah nama atau peran
          diperbarui administrator).
        </p>
      </section>

      {/* ---------- Zona bahaya ---------- */}
      {isSuperAdmin && isPasswordProvider && (
        <section
          className="panel step-panel section-gap"
          aria-labelledby="bahaya-judul"
          style={{ borderColor: "var(--burgundy-line)" }}
        >
          <h2 id="bahaya-judul" style={{ color: "var(--burgundy)" }}>
            <ShieldAlert size={18} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 8 }} />
            Zona bahaya — hapus akun
          </h2>
          <div className="pending-note" style={{ background: "var(--burgundy-soft)", borderColor: "var(--burgundy-line)" }}>
            <TriangleAlert size={18} aria-hidden="true" style={{ color: "var(--burgundy)" }} />
            <div>
              <b style={{ color: "var(--burgundy)" }}>Tindakan ini permanen</b>
              <p style={{ color: "var(--ink-2)" }}>
                Akun petugas ini akan dihapus dan tidak dapat dikembalikan. Pastikan masih ada
                Super Admin lain yang dapat masuk sebelum melanjutkan.
              </p>
            </div>
          </div>
          <label className="field">
            <span>
              Ketik email akunmu untuk konfirmasi: <span className="mono">{user?.email}</span>
            </span>
            <input
              className="input"
              type="email"
              value={delConfirm}
              onChange={(e) => setDelConfirm(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span>Password terakhir</span>
            <input
              className="input"
              type="password"
              value={delPw}
              onChange={(e) => setDelPw(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {delErr && (
            <p className="form-alert" role="alert">
              <CircleAlert size={16} aria-hidden="true" /> {delErr}
            </p>
          )}
          <button
            className="btn mt-s4"
            style={{ background: "var(--burgundy)", color: "#fff" }}
            disabled={delBusy || !delPw || delConfirm.trim().toLowerCase() !== (user?.email ?? "").toLowerCase()}
            onClick={deleteMyAccount}
          >
            {delBusy ? "Menghapus…" : "Hapus akun saya secara permanen"}
          </button>
          <p className="hint" style={{ marginTop: "var(--s2)" }}>
            Bila kamu <Link to="/admin/dashboard">batal</Link>, akun tetap aktif seperti semula.
          </p>
        </section>
      )}
    </AdminShell>
  );
}
