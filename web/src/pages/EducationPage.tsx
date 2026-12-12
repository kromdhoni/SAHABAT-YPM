import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Share2 } from "lucide-react";
import { PublicShell } from "../components/Layout";
import InfographicGallery from "../components/InfographicGallery";

const TOPICS = [
  ["#apa-itu", "Apa itu perundungan"],
  ["#konflik", "Konflik vs perundungan"],
  ["#jenis", "Jenis-jenis perundungan"],
  ["#membantu", "Cara membantu korban"],
  ["#melapor", "Cara melapor di sini"],
  ["#cyber", "Cyberbullying & keamanan digital"],
  ["#hakmu", "Hakmu untuk merasa aman"],
] as const;

export default function EducationPage() {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    const payload = {
      title: "SAHABAT YPM — Edukasi Anti-Bullying",
      text: "Materi singkat mengenal perundungan dan cara saling melindungi di sekolah:",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      throw new Error("no-share");
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // pengguna membatalkan dialog bagikan
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        /* clipboard tidak tersedia */
      }
    }
  }

  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Mengenal perundungan, melindungi satu sama lain.</h1>
          <p className="lede">
            Materi singkat untuk semua warga sekolah. Tidak ada yang salah dengan bertanya dan
            mencari bantuan.
          </p>
          <div className="row mt-s3">
            <button type="button" className="btn btn-secondary" onClick={share}>
              {copied ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
              {copied ? "Tautan disalin" : "Bagikan materi ini"}
            </button>
          </div>
        </div>

        <InfographicGallery flush />

        <section className="panel doc" style={{ marginTop: "var(--s5)" }}>
          <p className="toc-title">Daftar isi</p>
          <nav className="toc" aria-label="Daftar isi edukasi">
            {TOPICS.map(([href, label]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>

          <article>
            <h2 id="apa-itu">Apa itu perundungan?</h2>
            <p>
              Perundungan (bullying) adalah perlakuan menyakiti yang <strong>sengaja</strong>,{" "}
              <strong>berulang</strong>, dan <strong>tidak seimbang</strong> — satu pihak
              memiliki kuasa lebih daripada pihak yang disakiti. Bisa berupa kata-kata, tindakan
              fisik, pengucilan, atau serangan lewat dunia digital.
            </p>
            <p>
              Perundungan bukan "candaan biasa". Jika seseorang tersakiti dan meminta berhenti
              tetapi terus diteruskan, itu bukan bahan lelucon lagi.
            </p>

            <h2 id="konflik">Bedakan: konflik biasa atau perundungan?</h2>
            <ul>
              <li>
                <strong>Konflik biasa</strong> terjadi ketika dua pihak sama-sama tidak setuju,
                sama-sama bisa bicara, dan keduanya punya andil. Biasanya bisa diselesaikan
                dengan berbicara.
              </li>
              <li>
                <strong>Perundungan</strong> terjadi satu arah: pihak yang kuat menyakiti pihak
                yang lemah, berulang kali, dan sulit dihentikan oleh korban sendiri.
              </li>
            </ul>
            <p>
              Keduanya tetap perlu diselesaikan — tetapi perundungan butuh campur tangan orang
              dewasa agar tidak terus berulang.
            </p>

            <h2 id="jenis">Jenis-jenis perundungan</h2>
            <ul>
              <li>
                <strong>Verbal</strong> — ejekan, hinaan, nama panggilan yang merendahkan,
                ancaman lisan.
              </li>
              <li>
                <strong>Fisik</strong> — memukul, mendorong, menjegal, merusak atau menyembunyikan
                barang.
              </li>
              <li>
                <strong>Sosial/relasional</strong> — mengucilkan, menyebarkan rumor, mengajak
                yang lain untuk menjauhi seseorang.
              </li>
              <li>
                <strong>Cyberbullying</strong> — ejekan, ancaman, atau penyebaran konten lewat
                media sosial, grup chat, atau game online.
              </li>
              <li>
                <strong>Ekonomi</strong> — memeras uang atau barang, memaksa "bayar" agar tidak
                diganggu.
              </li>
            </ul>

            <h2 id="membantu">Jika kamu melihat teman diperundungi</h2>
            <ol>
              <li>
                <strong>Utamakan keselamatan.</strong> Jangan ikut serta atau merekam untuk
                hiburan. Jauhkan dirimu dari situasi yang berbahaya.
              </li>
              <li>
                <strong>Jangan tinggalkan korban sendirian</strong> bila aman. Kehadiranmu
                berarti besar.
              </li>
              <li>
                <strong>Cari orang dewasa tepercaya</strong> — guru, Guru BK, atau petugas
                sekolah. Melapor bukan "membela-belai", itu menolong.
              </li>
              <li>
                <strong>Dengarkan korban</strong> tanpa menghakimi. Kalimat sederhana seperti
                "kamu tidak salah" sangat membantu.
              </li>
              <li>
                <strong>Laporkan</strong> lewat SAHABAT YPM jika kamu merasa lebih nyaman tanpa
                dikenali.
              </li>
            </ol>

            <h2 id="melapor">Cara melapor di SAHABAT YPM</h2>
            <ol>
              <li>
                Buka halaman <Link to="/lapor">Laporkan sekarang</Link> dan jawab pertanyaan
                satu per satu — tidak perlu login, tidak perlu nama.
              </li>
              <li>
                Setelah terkirim, kamu menerima <strong>nomor laporan</strong> dan{" "}
                <strong>kode akses rahasia</strong>. Kode hanya tampil sekali — simpan baik-baik.
              </li>
              <li>
                Buka <Link to="/cek-laporan">Cek laporan</Link>, masukkan keduanya, dan kamu bisa
                membaca pesan petugas serta membalasnya.
              </li>
            </ol>

            <h2 id="cyber">Cyberbullying dan keamanan digital</h2>
            <ul>
              <li>
                Jangan membalas ejekan di media sosial — simpan tangkapan layar sebagai bukti,
                jangan menghapusnya.
              </li>
              <li>
                Batasi akunmu: jadikan profil privat, dan jangan membagikan kata sandi kepada
                siapa pun, termasuk teman dekat.
              </li>
              <li>
                Gunakan fitur blokir dan laporkan pada aplikasinya, lalu ceritakan kepada orang
                dewasa tepercaya.
              </li>
              <li>
                Hati-hati membagikan foto atau data pribadi — sekali tersebar, sulit ditarik
                kembali.
              </li>
            </ul>

            <h2 id="hakmu">Hakmu untuk merasa aman</h2>
            <p>
              Setiap siswa berhak belajar di lingkungan yang aman dan nyaman — itu diatur dalam
              kebijakan sekolah dan peraturan pendidikan nasional. Merasa tidak aman bukan hal
              yang kamu buat sendiri, dan meminta bantuan bukan tanda lemah.
            </p>
            <p>
              Bila kamu ingin didampingi, Guru BK dan tim penanganan sekolah siap mendengarkan
              tanpa menghakimi. Kamu juga bisa memulai dari{" "}
              <Link to="/bantuan">halaman bantuan segera</Link>.
            </p>
          </article>
        </section>
      </div>
    </PublicShell>
  );
}
