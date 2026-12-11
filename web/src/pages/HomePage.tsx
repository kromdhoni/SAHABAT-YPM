import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  KeyRound,
  LockKeyhole,
  MessageSquareHeart,
  Search,
  Send,
  Siren,
} from "lucide-react";
import { PublicShell } from "../components/Layout";
import InstallPrompt from "../components/InstallPrompt";
import { BULLYING_TYPE_HELP, BULLYING_TYPE_LABELS } from "../lib/labels";

export default function HomePage() {
  return (
    <PublicShell>
      {/* Hero — pesan perlindungan PRD §4.1 */}
      <div className="wrap">
        <section className="hero rise hero-split">
          <div className="hero-text">
            <h1>
              Kamu berhak merasa <em>aman</em> di sekolah.
            </h1>
            <p className="hero-tagline">
              <span className="tagline-line" aria-hidden="true" />
              <span className="tagline-text">
                Sistem aduan dan harapan anti-bullying terpadu · SMK YPM 14 Sumobito
              </span>
              <span className="tagline-line" aria-hidden="true" />
            </p>
            <p className="lede">
              Jika kamu mengalami, melihat, atau mengetahui tindakan perundungan, ceritakan kepada
              kami. Kamu tidak perlu mencantumkan namamu — laporanmu dijaga, diperiksa, dan
              ditindaklanjuti.
            </p>
            <div className="actions">
              <Link className="btn btn-primary btn-lg" to="/lapor">
                Laporkan sekarang <Send size={18} aria-hidden="true" />
              </Link>
              <Link className="btn btn-secondary btn-lg" to="/cek-laporan">
                Cek laporan <Search size={18} aria-hidden="true" />
              </Link>
            </div>
            <div className="trust">
              <span>
                <LockKeyhole size={15} aria-hidden="true" /> Tanpa nama &amp; tanpa login
              </span>
              <span className="dot" aria-hidden="true" />
              <span>
                <KeyRound size={15} aria-hidden="true" /> Kode akses pribadi
              </span>
              <span className="dot" aria-hidden="true" />
              <span>
                <HeartHandshake size={15} aria-hidden="true" /> Ditangani tim yang peduli
              </span>
            </div>
          </div>
          <img
            className="hero-logo"
            src="/logo.jpg"
            alt="Logo SAHABAT YPM — siswa saling mendukung, bersama lawan bullying"
            width={640}
            height={640}
          />
        </section>

        {/* Janji kerahasiaan */}
        <section className="panel-glass-on-dark promise on-dark" aria-label="Janji kerahasiaan">
          <div className="item">
            <LockKeyhole size={19} aria-hidden="true" />
            <div>
              <b>Identitasmu tidak wajib</b>
              <p>
                Laporan tanpa nama, tanpa kelas, tanpa login. Identitas hanya disimpan jika kamu
                memilihnya sendiri.
              </p>
            </div>
          </div>
          <div className="item">
            <KeyRound size={19} aria-hidden="true" />
            <div>
              <b>Kode rahasia hanya milikmu</b>
              <p>
                Setiap laporan mendapat nomor dan kode akses. Tanpa kode, tidak ada yang dapat
                membuka percakapanmu.
              </p>
            </div>
          </div>
          <div className="item">
            <MessageSquareHeart size={19} aria-hidden="true" />
            <div>
              <b>Kamu bisa mengobrol</b>
              <p>
                Petugas dapat bertanya dan membalas secara rahasia, memakai nama generik — bukan
                nama pribadi.
              </p>
            </div>
          </div>
        </section>

        {/* Cara melapor */}
        <section className="section" aria-labelledby="cara-melapor">
          <h2 id="cara-melapor">Cara melapor, empat langkah.</h2>
          <p className="sub">
            Tidak perlu login dan tidak perlu takut salah. Isi sebisamu — petugas akan menanyakan
            yang masih kurang melalui percakapan rahasia.
          </p>
          <ol className="how">
            <li>
              <span className="no" aria-hidden="true">
                01
              </span>
              <div>
                <b>Ceritakan kejadian</b>
                <p>
                  Pilih jenis laporan dan kategori, tuliskan waktu, tempat, dan kronologi
                  sebisamu.
                </p>
              </div>
            </li>
            <li>
              <span className="no" aria-hidden="true">
                02
              </span>
              <div>
                <b>Pilih identitasmu</b>
                <p>Anonim sepenuhnya, atau meninggalkan identitas secara sukarela.</p>
              </div>
            </li>
            <li>
              <span className="no" aria-hidden="true">
                03
              </span>
              <div>
                <b>Simpan nomor &amp; kode rahasia</b>
                <p>
                  Kode tampil hanya sekali. Kombinasilah untuk membuka pelacakan dan membalas
                  pesan.
                </p>
              </div>
            </li>
            <li>
              <span className="no" aria-hidden="true">
                04
              </span>
              <div>
                <b>Ikuti perkembangannya</b>
                <p>
                  Petugas memperbarui status dan menghubungimu melalui halaman cek laporan.
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* Anonimitas: tiga lapisan (PRD §9.2) */}
        <section className="section" aria-labelledby="anonimitas">
          <h2 id="anonimitas">Apa yang terjadi dengan identitasmu.</h2>
          <p className="sub">
            Kerahasiaan dirancang berlapis — bukan sekadar tidak menampilkan nama.
          </p>
          <div className="panel-navy anon on-dark">
            <div className="layers">
              <div className="layer">
                <span className="no" aria-hidden="true">
                  1/
                </span>
                <div>
                  <b>Anonimitas pelapor</b>
                  <p>
                    Formulir tidak pernah meminta nama, NIS, kelas, nomor HP, atau akun — kecuali
                    kamu yang memilih memberikannya.
                  </p>
                </div>
              </div>
              <div className="layer">
                <span className="no" aria-hidden="true">
                  2/
                </span>
                <div>
                  <b>Kerahasiaan isi laporan</b>
                  <p>
                    Kronologi, bukti, dan percakapan hanya dapat dibuka petugas berwenang dengan
                    kewenangan yang sesuai.
                  </p>
                </div>
              </div>
              <div className="layer">
                <span className="no" aria-hidden="true">
                  3/
                </span>
                <div>
                  <b>Keamanan sistem</b>
                  <p>
                    Kode akses disimpan sebagai hash kriptografis, bukti tersimpan privat, dan
                    sistem mencatat setiap akses petugas.
                  </p>
                </div>
              </div>
            </div>
            <p className="honest">
              Yang perlu kamu tahu: tidak ada sistem web yang bisa menjamin anonimitas absolut —
              perangkat, jaringan, dan penyedia layanan bisa meninggalkan jejak teknis di luar
              kendali aplikasi. Karena itu kami merancang sebisamu agar identitasmu tidak bocor
              dari sistem ini.
            </p>
          </div>
        </section>

        {/* Mengenali perundungan */}
        <section className="section" aria-labelledby="jenis">
          <h2 id="jenis">Mengenali perundungan.</h2>
          <p className="sub">
            Perundungan berulang dan sengaja menyakiti — berbeda dari pertengkaran biasa antara
            teman. Bentuknya bisa seperti ini:
          </p>
          <dl className="types">
            {Object.entries(BULLYING_TYPE_LABELS).map(([id, label]) => (
              <div key={id}>
                <dt>
                  <span className="mono-tag" aria-hidden="true">
                    {String(Object.keys(BULLYING_TYPE_LABELS).indexOf(id) + 1).padStart(2, "0")}
                  </span>
                  {label}
                </dt>
                <dd>{BULLYING_TYPE_HELP[id]}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Edukasi */}
        <section className="section" aria-labelledby="edukasi">
          <h2 id="edukasi">Belajar melindungi diri dan teman.</h2>
          <p className="sub">
            Materi singkat untuk mengenali situasi, membantu korban, dan menjaga keamanan
            digitalmu.
          </p>
          <div className="panel panel-tint" style={{ padding: "var(--s4)" }}>
            <div className="row row-between" style={{ gap: "var(--s3)" }}>
              <div className="row" style={{ gap: 12, flex: 1, minWidth: 260 }}>
                <BookOpen size={22} color="var(--green)" aria-hidden="true" />
                <p className="small" style={{ color: "var(--ink-2)", maxWidth: "56ch" }}>
                  Perbedaan konflik dan perundungan · cara membantu korban · bahaya cyberbullying
                  · hakmu untuk merasa aman · informasi pendampingan Guru BK.
                </p>
              </div>
              <Link className="btn btn-secondary" to="/edukasi">
                Buka materi <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Bantuan segera */}
        <section className="section" aria-labelledby="bantuan-segera">
          <div className="help-strip">
            <div>
              <h2 id="bantuan-segera">Butuh bantuan sekarang?</h2>
              <p>
                Jika keselamatanmu sedang terancam, jangan menunggu respons website. Temui guru,
                Guru BK, atau orang dewasa tepercaya — atau hubungi SAPA 129 (telepon gratis,
                24 jam).
              </p>
            </div>
            <Link className="btn btn-danger" to="/bantuan">
              <Siren size={16} aria-hidden="true" /> Panduan bantuan segera
            </Link>
          </div>
        </section>
      </div>
      <InstallPrompt />
    </PublicShell>
  );
}
