import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Pause,
  Play,
  X,
} from "lucide-react";

interface Slide {
  slug: string;
  title: string;
  desc: string;
  alt: string;
  points: string[];
}

const SLIDES: Slide[] = [
  {
    slug: "langkah-menghadapi-bullying",
    title: "Langkah yang Harus Dilakukan Ketika Melihat atau Mengalami Bullying",
    desc: "Enam langkah aman: tetap tenang, dukung korban, laporkan, kumpulkan bukti, jaga rahasia, dan ikut peduli.",
    alt: "Infografis enam langkah menghadapi bullying: tetap tenang, dukung korban, laporkan ke guru atau BK melalui SAHABAT YPM, kumpulkan bukti, jaga rahasia kasus, dan ikut peduli mewujudkan sekolah yang aman.",
    points: [
      "Tetap tenang dan kendalikan emosi",
      "Dukung korban — tunjukkan ia tidak sendiri",
      "Laporkan ke guru, BK, atau melalui SAHABAT YPM",
      "Kumpulkan bukti dan jaga rahasia kasus",
    ],
  },
  {
    slug: "empat-bentuk-bullying",
    title: "Kenali 4 Bentuk Bullying!",
    desc: "Fisik, verbal, sosial, dan digital — kenali contohnya agar kamu dan temanmu bisa mencegah dan melapor lebih awal.",
    alt: "Infografis empat bentuk bullying: fisik seperti memukul dan mendorong; verbal seperti menghina dan memanggil nama buruk; sosial seperti mengucilkan dan menyebarkan gosip; digital melalui media sosial dan internet.",
    points: [
      "Fisik — memukul, menendang, mendorong, menjambak",
      "Verbal — menghina, mengejek, memanggil nama buruk",
      "Sosial — mengucilkan dan menyebarkan gosip",
      "Digital — hinaan dan penyebaran foto memalukan di internet",
    ],
  },
  {
    slug: "dukung-korban-berani-melapor",
    title: "Dukung Korban, Berani Melapor!",
    desc: "Korban bullying tidak sendiri. Dengarkan dengan empati, berikan semangat, dan laporkan melalui SAHABAT YPM.",
    alt: "Infografis dukungan bagi korban bullying: korban tidak sendiri, dengarkan dengan sabar dan empati, berikan dukungan moral, dan laporkan perundungan melalui SAHABAT YPM dengan tiga langkah mudah.",
    points: [
      "Korban bullying tidak sendiri",
      "Dengarkan dengan sabar dan penuh empati",
      "Berikan dukungan moral dan semangat",
      "Berani melapor lewat SAHABAT YPM (bisa lewat QR code)",
    ],
  },
  {
    slug: "apa-itu-sahabat-ypm",
    title: "Apa Itu SAHABAT YPM?",
    desc: "Sistem aduan dan harapan anti-bullying terpadu SMK YPM 14 Sumobito — anonim, cepat, mudah, dan rahasia.",
    alt: "Infografis pengenalan SAHABAT YPM: sistem aduan dan harapan anti-bullying terpadu yang anonim, cepat dan mudah digunakan, langsung ditangani tim sekolah, dengan cara menggunakan melalui aplikasi atau QR code.",
    points: [
      "Anonim — identitas pelapor terjaga",
      "Cepat dan mudah digunakan",
      "Langsung ditangani tim sekolah",
      "Akses via aplikasi ini atau QR code",
    ],
  },
];

const AUTOPLAY_MS = 6000;

export default function InfographicGallery({ flush = false }: { flush?: boolean }) {
  const [idx, setIdx] = useState(0);
  const [autoplay, setAutoplay] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [paused, setPaused] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const current = SLIDES[idx];
  const go = useCallback((next: number) => {
    setIdx(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);
  const manualGo = useCallback(
    (next: number) => {
      go(next);
      setAutoplay(false);
    },
    [go]
  );

  // Autoplay: berhenti saat hover/fokus/dialog, dan mati setelah navigasi manual
  useEffect(() => {
    if (!autoplay || paused || dialogOpen) return;
    const t = setInterval(() => go(idx + 1), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [autoplay, paused, dialogOpen, idx, go]);

  function openDialog() {
    setDialogOpen(true);
    dialogRef.current?.showModal();
  }
  function closeDialog() {
    dialogRef.current?.close();
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") manualGo(idx + 1);
    if (e.key === "ArrowLeft") manualGo(idx - 1);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current == null) return;
    const delta = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (delta < -40) manualGo(idx + 1);
    else if (delta > 40) manualGo(idx - 1);
  };

  return (
    <section
      id="media"
      className="media-section"
      aria-labelledby="media-judul"
      style={flush ? { marginTop: 0 } : undefined}
    >
      <div className="row row-between" style={{ alignItems: "flex-end" }}>
        <div>
          <h2 id="media-judul">Media Infografis Anti-Bullying</h2>
          <p className="sub" style={{ marginBottom: 0 }}>
            Empat infografis resmi SMK YPM 14 Sumobito — geser, pilih thumbnail, atau perbesar untuk dibaca.
          </p>
        </div>
        <span className="mono ink-3" aria-hidden="true">
          {idx + 1} / {SLIDES.length}
        </span>
      </div>

      <div
        className="media-stage panel-navy on-dark"
        role="region"
        aria-roledescription="carousel"
        aria-label="Galeri infografis anti-bullying. Gunakan tombol atau geser untuk berpindah."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="media-visual">
          <img
            key={current.slug}
            className="media-img"
            src={`/infografis/${current.slug}.jpg`}
            alt={current.alt}
            width={900}
            height={1350}
            draggable={false}
          />
          <button
            type="button"
            className="media-zoom"
            onClick={openDialog}
            aria-label={`Perbesar infografis: ${current.title}`}
          >
            <Expand size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="media-info">
          <span className="badge badge-solid-blue" aria-hidden="true">
            Infografis {idx + 1} dari {SLIDES.length}
          </span>
          <h3>{current.title}</h3>
          <p>{current.desc}</p>
          <ul className="media-points">
            {current.points.map((p) => (
              <li key={p}>
                <Check size={16} aria-hidden="true" /> {p}
              </li>
            ))}
          </ul>

          <div className="media-controls">
            <button
              type="button"
              className="btn btn-on-dark media-nav-btn"
              onClick={() => manualGo(idx - 1)}
              aria-label="Infografis sebelumnya"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-on-dark media-nav-btn"
              onClick={() => setAutoplay((a) => !a)}
              aria-label={autoplay ? "Jeda pemutaran otomatis" : "Putar otomatis galeri"}
              aria-pressed={autoplay}
            >
              {autoplay ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="btn btn-on-dark media-nav-btn"
              onClick={() => manualGo(idx + 1)}
              aria-label="Infografis berikutnya"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <span className="media-count mono" aria-hidden="true">
              {idx + 1} / {SLIDES.length}
            </span>
            <a
              className="btn btn-on-dark"
              href={`/infografis/${current.slug}-full.jpg`}
              download={`${current.slug}.jpg`}
            >
              <Download size={16} aria-hidden="true" /> Unduh poster
            </a>
          </div>
          <p className="media-hint">
            Geser gambar atau gunakan tombol panah kiri/kanan. Ketuk ikon perbesar untuk membaca detailnya.
          </p>
        </div>
      </div>

      <div className="media-thumbs" role="group" aria-label="Pilih infografis">
        {SLIDES.map((s, i) => (
          <button
            key={s.slug}
            type="button"
            className={`media-thumb${i === idx ? " active" : ""}`}
            onClick={() => manualGo(i)}
            aria-pressed={i === idx}
            aria-label={`Infografis ${i + 1}: ${s.title}`}
          >
            <img
              src={`/infografis/${s.slug}-thumb.jpg`}
              alt=""
              width={300}
              height={450}
              loading="lazy"
              draggable={false}
            />
            <span>{s.title}</span>
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="media-dialog"
        aria-label={`Infografis: ${current.title}`}
        onClose={() => setDialogOpen(false)}
      >
        <div className="media-dialog-inner">
          <div className="media-dialog-head">
            <h3>{current.title}</h3>
            <button type="button" className="btn btn-secondary media-nav-btn" onClick={closeDialog} aria-label="Tutup tampilan besar">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <img src={`/infografis/${current.slug}-full.jpg`} alt={current.alt} width={1024} height={1536} />
          <div className="media-dialog-foot">
            <button type="button" className="btn btn-secondary" onClick={() => manualGo(idx - 1)} aria-label="Infografis sebelumnya">
              <ChevronLeft size={17} aria-hidden="true" /> Sebelumnya
            </button>
            <span className="mono ink-2">
              {idx + 1} / {SLIDES.length}
            </span>
            <button type="button" className="btn btn-primary" onClick={() => manualGo(idx + 1)} aria-label="Infografis berikutnya">
              Berikutnya <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
