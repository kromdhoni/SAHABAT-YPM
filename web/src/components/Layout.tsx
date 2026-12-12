import { useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, BookOpen, HeartHandshake, Images, LayoutDashboard, LockKeyhole, Search, Send, Settings2, Siren } from "lucide-react";
import { auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

/** Logo resmi SAHABAT YPM (gambar upload pemilik) — dipakai di semua shell. */
export function BrandMark({ size = 52 }: { size?: number }) {
  return (
    <img
      className="brand-logo"
      src="/logo.jpg"
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#konten-utama">
        Lompat ke konten utama
      </a>
      <header className="site-header">
        <div className="wrap bar">
          <Link to="/" className="brand" aria-label="SAHABAT YPM — beranda">
            <BrandMark />
            <span>
              <span className="brand-name">
                SAHABAT <b>YPM</b>
              </span>
              <span
                className="brand-tagline"
                aria-label="Sistem aduan dan harapan anti-bullying terpadu, SMK YPM 14 Sumobito"
              >
                <span className="tagline-track" aria-hidden="true">
                  {[0, 1].map((i) => (
                    <span className="tagline-seg" key={i}>
                      Sistem aduan dan harapan anti-bullying terpadu ·{" "}
                      <span className="tagline-school">SMK YPM 14 SUMOBITO</span> ·
                    </span>
                  ))}
                </span>
              </span>
            </span>
          </Link>
          <nav className="main-nav" aria-label="Navigasi utama">
            <NavLink to="/edukasi">
              <BookOpen size={17} aria-hidden="true" />
              <span>Edukasi</span>
            </NavLink>
            <NavLink to="/bantuan">
              <Siren size={17} aria-hidden="true" />
              <span>Bantuan</span>
            </NavLink>
            <NavLink to="/cek-laporan" className="nav-cta">
              <Search size={17} aria-hidden="true" />
              <span>Cek laporan</span>
            </NavLink>
            <NavLink to="/admin/login" aria-label="Masuk area petugas" title="Masuk area petugas">
              <LockKeyhole size={17} aria-hidden="true" />
              <span>Petugas</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main id="konten-utama">{children}</main>
      <footer className="site-footer on-dark">
        <div className="wrap">
          <div className="cols">
            <div style={{ maxWidth: 340 }}>
              <div className="row" style={{ gap: 11 }}>
                <BrandMark size={46} />
                <div>
                  <div className="brand-name" style={{ color: "#fff" }}>
                    SAHABAT <b style={{ color: "#7fb8ff" }}>YPM</b>
                  </div>
                  <div className="footer-tagline">
                    Sistem aduan dan harapan anti-bullying terpadu · SMK YPM 14 Sumobito
                  </div>
                </div>
              </div>
              <p className="micro" style={{ marginTop: 14, lineHeight: 1.7 }}>
                Ruang aman untuk menyampaikan pengaduan dan harapan. Berani melapor, aman
                terlindungi.
              </p>
            </div>
            <div>
              <h3>Layanan</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid" }}>
                <li>
                  <Link to="/lapor">
                    <Send size={14} aria-hidden="true" style={{ marginRight: 7 }} />
                    Buat laporan
                  </Link>
                </li>
                <li>
                  <Link to="/cek-laporan">
                    <Search size={14} aria-hidden="true" style={{ marginRight: 7 }} />
                    Cek status laporan
                  </Link>
                </li>
                <li>
                  <Link to="/edukasi">
                    <BookOpen size={14} aria-hidden="true" style={{ marginRight: 7 }} />
                    Edukasi anti-bullying
                  </Link>
                </li>
                <li>
                  <Link to="/edukasi#media">
                    <Images size={14} aria-hidden="true" style={{ marginRight: 7 }} />
                    Media infografis
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3>Sekolah</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid" }}>
                <li>
                  <Link to="/tentang">Tentang SAHABAT YPM</Link>
                </li>
                <li>
                  <Link to="/privasi">Privasi &amp; anonimitas</Link>
                </li>
                <li>
                  <Link to="/bantuan">
                    <HeartHandshake size={14} aria-hidden="true" style={{ marginRight: 7 }} />
                    Bantuan segera
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="legal">
            SAHABAT YPM membantu penanganan laporan sesuai prosedur sekolah — bukan layanan
            darurat 24 jam. Jika kamu atau temanmu dalam bahaya langsung, segera temui guru,
            Guru BK, atau orang dewasa tepercaya. Identitas pelapor tidak diwajibkan, dan tidak
            ada sistem yang dapat menjanjikan anonimitas absolut.
          </p>
        </div>
      </footer>
    </>
  );
}

export function AdminShell({
  email,
  role,
  children,
}: {
  email: string;
  role?: string;
  children: React.ReactNode;
}) {
  const nav = useNavigate();

  // Sesi berakhir/hilang dari mana pun (termasuk tombol Keluar) -> ke halaman login.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) nav("/admin/login", { replace: true });
    });
    return unsub;
  }, [nav]);

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch {
      /* tetap arahkan ke login walau signOut gagal di jaringan */
    } finally {
      nav("/admin/login", { replace: true });
    }
  }

  return (
    <>
      <div className="admin-topbar on-dark glass-on-dark">
        <div className="wrap bar">
          <Link to="/admin/dashboard" className="ident" style={{ textDecoration: "none" }}>
            <BrandMark size={40} />
            <span>
              <span className="brand-name">SAHABAT YPM</span>
              <span className="who">Area petugas{role ? ` · ${role}` : ""}</span>
            </span>
          </Link>
          <div className="row" style={{ gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <span className="micro" style={{ color: "var(--ink-on-dark-3)" }}>
              {email}
            </span>
            <button
              type="button"
              className="btn btn-on-dark"
              style={{ minHeight: 44 }}
              onClick={handleSignOut}
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
      <nav className="admin-subnav on-dark" aria-label="Navigasi area petugas">
        <div className="wrap subnav-row">
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) => `subnav-link${isActive ? " active" : ""}`}
          >
            <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
          </NavLink>
          <NavLink
            to="/admin/statistik"
            className={({ isActive }) => `subnav-link${isActive ? " active" : ""}`}
          >
            <BarChart3 size={16} aria-hidden="true" /> Statistik
          </NavLink>
          <NavLink
            to="/admin/pengaturan"
            className={({ isActive }) => `subnav-link${isActive ? " active" : ""}`}
          >
            <Settings2 size={16} aria-hidden="true" /> Pengaturan
          </NavLink>
        </div>
      </nav>
      <main id="konten-utama" className="wrap" style={{ paddingBottom: 40 }}>
        {children}
      </main>
    </>
  );
}
