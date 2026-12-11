import { Link } from "react-router-dom";
import { PublicShell } from "../components/Layout";

export function AboutPage() {
  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Tentang SAHABAT YPM.</h1>
          <p className="lede">
            Sistem aduan dan harapan anti-bullying terpadu SMK YPM 14 Sumobito, Jombang, Jawa
            Timur.
          </p>
        </div>

        <section className="panel doc">
          <article>
            <h2>Untuk apa SAHABAT YPM ada</h2>
            <p>
              SAHABAT YPM memberi setiap siswa ruang untuk menyampaikan pengaduan maupun harapan
              tanpa rasa takut — dengan anonimitas yang dijaga, komunikasi rahasia dua arah, dan
              penanganan yang terdokumentasi sampai tindak lanjutnya.
            </p>
            <p>
              Aplikasi ini menjadi bagian dari upaya sekolah membangun budaya sekolah yang aman
              dan nyaman: laporan tidak berhenti sebagai kotak masuk, melainkan diperiksa
              manusia, dinilai tingkat urgensinya, dan ditindaklanjuti oleh tim yang ditunjuk.
            </p>

            <h2>Prinsip kami</h2>
            <dl className="review-list" style={{ marginTop: 0 }}>
              <div>
                <dt>Anonimitas</dt>
                <dd>Identitas pelapor tidak diwajibkan.</dd>
              </div>
              <div>
                <dt>Perlindungan</dt>
                <dd>Informasi sensitif hanya untuk petugas berwenang.</dd>
              </div>
              <div>
                <dt>Komunikasi</dt>
                <dd>Pelapor dapat berbicara tanpa membuka identitas.</dd>
              </div>
              <div>
                <dt>Akuntabilitas</dt>
                <dd>Setiap laporan memiliki riwayat dan tindak lanjut.</dd>
              </div>
              <div>
                <dt>Empati</dt>
                <dd>Keselamatan dan pemulihan korban diutamakan.</dd>
              </div>
              <div>
                <dt>Keadilan</dt>
                <dd>Pemeriksaan dilakukan objektif dan tidak menghakimi.</dd>
              </div>
            </dl>

            <h2>Siapa yang menangani laporan</h2>
            <p>
              Laporan diterima dan diperiksa oleh tim penanganan khusus yang ditunjuk kepala
              sekolah, bekerja bersama Guru BK untuk pendampingan psikososial. Setiap akses
              petugas terhadap laporan dicatat dalam jejak audit.
            </p>

            <h2>Yang bukan menjadi fungsi SAHABAT YPM</h2>
            <ul>
              <li>Bukan alat untuk menghukum siswa secara otomatis.</li>
              <li>
                Bukan tempat mempublikasikan nama terduga pelaku atau menyebarkan tuduhan dan
                gosip.
              </li>
              <li>Bukan pengganti konseling langsung.</li>
              <li>
                Bukan layanan darurat 24 jam — dalam keadaan bahaya langsung, temui orang dewasa
                tepercaya.
              </li>
              <li>
                Bukan penentu kesalahan seseorang: laporan adalah informasi awal yang wajib
                ditelaah dan diverifikasi.
              </li>
            </ul>

            <h2>Kontak</h2>
            <p>
              SMK YPM 14 Sumobito, Jombang, Jawa Timur. Pertanyaan seputar layanan ini dapat
              disampaikan melalui kantor sekolah kepada penanggung jawab SAHABAT YPM.
            </p>
          </article>
        </section>
      </div>
    </PublicShell>
  );
}

export function PrivacyPage() {
  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Privasi &amp; anonimitas.</h1>
          <p className="lede">
            Ringkasan cara SAHABAT YPM menjaga data kamu — ditulis dengan bahasa sederhana.
          </p>
        </div>

        <section className="panel doc">
          <article>
            <h2>Data yang tidak kami minta</h2>
            <p>
              Untuk melapor secara anonim, kami <strong>tidak pernah meminta</strong> nama, NIS,
              kelas, nomor telepon, alamat email, maupun akun. Tidak ada login untuk pelapor, dan
              tidak ada draft laporan yang disimpan di perangkatmu.
            </p>

            <h2>Data yang kami simpan</h2>
            <ul>
              <li>
                <strong>Isi laporan</strong> — jenis kejadian, waktu, lokasi, kronologi, dan
                informasi pihak terkait (bila kamu menuliskannya).
              </li>
              <li>
                <strong>Nomor laporan</strong> — dibuat otomatis, tidak berisi data pribadi.
              </li>
              <li>
                <strong>Kode akses</strong> — hanya disimpan sebagai hash kriptografis, sehingga
                tidak ada yang dapat membacanya, termasuk petugas.
              </li>
              <li>
                <strong>Percakapan</strong> — pesan antara kamu dan petugas, terlindungi kode
                akses.
              </li>
              <li>
                <strong>Identitas sukarela</strong> — hanya jika kamu memilih memberikannya;
                disimpan terpisah dan hanya dapat dibuka petugas dengan izin khusus. Setiap
                pembukaan tercatat.
              </li>
            </ul>

            <h2>Tiga lapis perlindungan</h2>
            <ol>
              <li>
                <strong>Anonimitas pelapor</strong> — pelaporan tanpa identitas.
              </li>
              <li>
                <strong>Kerahasiaan isi laporan</strong> — kronologi dan percakapan hanya untuk
                petugas berwenang.
              </li>
              <li>
                <strong>Keamanan sistem</strong> — enkripsi saat transit (HTTPS), pembatasan
                akses berbasis peran, catatan audit, serta minimalisasi data teknis. Alamat IP
                tidak disimpan sebagai data pelapor.
              </li>
            </ol>

            <h2>Batas yang perlu kamu ketahui</h2>
            <p>
              Tidak ada sistem web yang dapat menjanjikan anonimitas absolut. Perangkat, jaringan,
              dan penyedia layanan dapat meninggalkan jejak teknis di luar kendali aplikasi. Kami
              merancang sebisamu agar identitas tidak bocor dari sistem ini — dan kami tidak
              mengklaim lebih dari itu.
            </p>

            <h2>Retensi dan penghapusan</h2>
            <p>
              Laporan disimpan selama diperlukan untuk penanganan sesuai kebijakan retensi
              sekolah dan ketentuan perlindungan data yang berlaku, termasuk UU Pelindungan Data
              Pribadi (UU No. 27 Tahun 2022) dan ketentuan perlindungan anak. Pemusnahan data
              dilakukan terkontrol dan tercatat.
            </p>

            <h2>Hak kamu</h2>
            <ul>
              <li>Melaporkan tanpa mencantumkan identitas.</li>
              <li>Mengundurkan diri dari percakapan kapan saja dengan berhenti mengirim pesan.</li>
              <li>
                Meminta penjelasan tentang data yang tersimpan melalui penanggung jawab SAHABAT
                YPM di kantor sekolah.
              </li>
            </ul>
          </article>
        </section>
      </div>
    </PublicShell>
  );
}

export function HelpPage() {
  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Bantuan segera.</h1>
          <p className="lede">
            Jika kamu atau temanmu sedang dalam bahaya, jangan menunggu respons website. Lakukan
            ini sekarang.
          </p>
        </div>

        <section className="panel doc">
          <article>
            <h2>Sedang dalam bahaya langsung?</h2>
            <ol>
              <li>
                <strong>Pergi ke tempat yang ramai</strong> — ruang guru, kantin, atau tempat
                banyak orang dewasa.
              </li>
              <li>
                <strong>Temui orang dewasa tepercaya</strong> — guru mana pun, Guru BK, wali
                kelas, atau kepala sekolah. Mereka wajib membantumu.
              </li>
              <li>
                <strong>Telepon SAPA 129</strong> — layanan telepon perlindungan anak KemenPPPA:
                gratis, 24 jam, dari semua jaringan.
              </li>
              <li>
                <strong>Beri tahu orang tuamu atau wali</strong>, sebisamu, sesuai keadaan.
              </li>
            </ol>

            <h2>Jika kamu khawatir tentang temanmu</h2>
            <ul>
              <li>Dengarkan dulu, jangan menghakimi, dan jangan berjanjinya kerahasiaan penuh bila ada bahaya.</li>
              <li>Dampingi dia menemui guru atau Guru BK bila dia bersedia.</li>
              <li>
                Jika dia belum siap, kamu tetap dapat melaporkan kejadiannya lewat{" "}
                <Link to="/lapor">SAHABAT YPM</Link> secara anonim.
              </li>
            </ul>

            <h2>Setelah melapor di SAHABAT YPM</h2>
            <ul>
              <li>
                Simpan nomor laporan dan kode akses rahasiamu — keduanya dibutuhkan untuk{" "}
                <Link to="/cek-laporan">membuka percakapan</Link>.
              </li>
              <li>
                Jika keadaanmu memburuk, tuliskan di percakapan: petugas memprioritaskan laporan
                yang masih berlangsung.
              </li>
              <li>
                Untuk pendampingan psikososial, Guru BK siap menjadwalkan pertemuan — dapat
                diminta lewat percakapan.
              </li>
            </ul>

            <h2>Ingat</h2>
            <p>
              SAHABAT YPM membantu pemeriksaan dan perlindungan sesuai prosedur sekolah — bukan
              layanan darurat 24 jam. Untuk keadaan darurat, gunakan panduan di atas terlebih
              dahulu.
            </p>
          </article>
        </section>
      </div>
    </PublicShell>
  );
}
