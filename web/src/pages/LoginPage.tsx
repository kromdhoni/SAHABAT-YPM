import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CircleAlert, LogIn, LockKeyhole } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { PublicShell } from "../components/Layout";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function login() {
    setBusy(true);
    setErr("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      nav("/admin/dashboard");
    } catch {
      setErr("Login gagal. Periksa email dan kata sandi, atau hubungi administrator untuk pengaturan akun.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24, maxWidth: 480 }}>
        <div className="page-head" style={{ padding: "var(--s6) 0 var(--s3)" }}>
          <h1>Masuk area petugas.</h1>
          <p className="lede">
            Khusus petugas berwenang SMK YPM 14 Sumobito. Akun dan peran dikelola Super Admin —
            setiap akses terhadap laporan tercatat.
          </p>
        </div>

        <section className="panel step-panel" aria-label="Formulir login petugas">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) login();
            }}
          >
            <label className="field" style={{ marginTop: 0 }}>
              <span>Email petugas</span>
              <input
                className="input"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Kata sandi</span>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {err && (
              <p className="form-alert" role="alert">
                <CircleAlert size={17} aria-hidden="true" />
                {err}
              </p>
            )}
            <button className="btn btn-primary btn-block" style={{ marginTop: "var(--s4)" }} disabled={busy}>
              {busy ? "Memeriksa…" : "Masuk"} <LogIn size={16} aria-hidden="true" />
            </button>
          </form>
          <p className="hint" style={{ marginTop: "var(--s3)" }}>
            <LockKeyhole size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
            Percobaan masuk yang gagal berulang akan dibatasi oleh sistem.
          </p>
        </section>

        <p className="micro ink-3" style={{ textAlign: "center", marginTop: "var(--s3)" }}>
          <Link to="/" className="small" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44 }}>
            <ArrowLeft size={14} aria-hidden="true" /> Kembali ke halaman siswa
          </Link>
        </p>
      </div>
    </PublicShell>
  );
}
