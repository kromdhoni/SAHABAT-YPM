import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  Info,
  LockKeyhole,
  Paperclip,
  Send,
  ShieldCheck,
  UserRoundX,
} from "lucide-react";
import { PublicShell } from "../components/Layout";
import { createReport } from "../services/firestore";
import {
  BULLYING_TYPE_HELP,
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  REPORT_TYPE_LABELS,
} from "../lib/labels";

const STEP_TITLES = [
  "Jenis laporan",
  "Jenis kejadian",
  "Waktu dan lokasi",
  "Kronologi",
  "Pihak terkait",
  "Bukti pendukung",
  "Pilihan identitas",
  "Konfirmasi",
] as const;

interface FormState {
  reportType: string | null;
  types: string[];
  date: string;
  time: string;
  location: string;
  detail: string;
  description: string;
  ongoing: string;
  involved: string;
  involvedUnknown: boolean;
  identity: "ANON" | "VOLUNTARY";
  name: string;
  className: string;
  contact: string;
  consent: boolean;
}

const initialState: FormState = {
  reportType: null,
  types: [],
  date: "",
  time: "",
  location: "CLASSROOM",
  detail: "",
  description: "",
  ongoing: "YES",
  involved: "",
  involvedUnknown: false,
  identity: "ANON",
  name: "",
  className: "",
  contact: "",
  consent: false,
};

interface Created {
  reportNumber: string;
  accessToken: string;
}

export default function ReportPage() {
  const [step, setStep] = useState(0);
  const [v, setV] = useState<FormState>(initialState);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setV((old) => ({ ...old, [key]: value }));

  const toggleType = (id: string) =>
    setV((old) => ({
      ...old,
      types: old.types.includes(id) ? old.types.filter((x) => x !== id) : [...old.types, id],
    }));

  function stepValid(s: number): boolean {
    switch (s) {
      case 0:
        return v.reportType !== null;
      case 1:
        return v.types.length > 0;
      case 3:
        return v.description.trim().length >= 15;
      case 6:
        return v.identity === "ANON" || v.name.trim().length >= 2;
      case 7:
        return v.consent;
      default:
        return true;
    }
  }

  function go(next: number) {
    setStep(next);
    setErr("");
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      const r = await createReport({
        reportType: v.reportType ?? "",
        types: v.types,
        date: v.date || null,
        time: v.time || null,
        location: v.location,
        locationDetail: v.detail,
        description: v.description,
        ongoing: v.ongoing,
        involved: v.involvedUnknown ? "" : v.involved,
        involvedUnknown: v.involvedUnknown,
        identity: v.identity,
        name: v.name,
        className: v.className,
        contact: v.contact,
      });
      setCreated({ reportNumber: r.reportNumber, accessToken: r.accessToken });
      try {
        navigator.vibrate?.(20);
      } catch {
        /* perangkat tidak mendukung getaran */
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (created) return <Receipt created={created} />;

  return (
    <PublicShell>
      <div className="wrap-narrow wizard-page" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Ceritakan apa yang terjadi.</h1>
          <p className="lede">
            Isi sebisamu — yang penting adalah kejadian utamanya. Tidak ada field yang
            mengharuskanmu menuliskan namamu.
          </p>
        </div>

        <div className="wizard-meta">
          <span className="count">
            Langkah <b>{step + 1}</b> / {STEP_TITLES.length}
          </span>
          <span className="count" aria-hidden="true">
            {STEP_TITLES[step]}
          </span>
        </div>
        <div className="progress" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEP_TITLES.length} aria-label="Kemajuan formulir">
          {STEP_TITLES.map((t, i) => (
            <span key={t} className={i <= step ? "on" : ""} />
          ))}
        </div>

        <div ref={panelRef}>
          <section key={step} className="panel step-panel slide-in" aria-label={STEP_TITLES[step]}>
            {step === 0 && (
              <>
                <h2>Sebagai apa kamu melapor?</h2>
                <p className="step-lede">Semua pilihan diperlakukan sama rahasia.</p>
                <div className="choices" role="radiogroup" aria-label="Jenis laporan">
                  {(
                    [
                      ["VICTIM", "Saya mengalami sendiri", "Kamu korban perundungan yang dilaporkan."],
                      ["WITNESS", "Saya melihat teman mengalaminya", "Kamu saksi kejadian yang menimpa orang lain."],
                      ["INFORMATION", "Saya mengetahui dugaan kejadian", "Kamu punya informasi awal tentang dugaan perundungan."],
                    ] as const
                  ).map(([id, title, desc]) => (
                    <label key={id} className={`choice ${v.reportType === id ? "checked" : ""}`}>
                      <input
                        type="radio"
                        name="reportType"
                        checked={v.reportType === id}
                        onChange={() => set("reportType", id)}
                      />
                      <span className="mark" aria-hidden="true" />
                      <span>
                        <b>{title}</b>
                        <p>{desc}</p>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2>Kejadian seperti apa yang terjadi?</h2>
                <p className="step-lede">Pilih satu atau beberapa. Boleh memilih "Lainnya".</p>
                <div className="choices">
                  {Object.entries(BULLYING_TYPE_LABELS).map(([id, label]) => (
                    <label key={id} className={`choice ${v.types.includes(id) ? "checked" : ""}`}>
                      <input
                        type="checkbox"
                        checked={v.types.includes(id)}
                        onChange={() => toggleType(id)}
                      />
                      <span className="mark" aria-hidden="true" />
                      <span>
                        <b>{label}</b>
                        <p>{BULLYING_TYPE_HELP[id]}</p>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2>Kapan dan di mana terjadi?</h2>
                <p className="step-lede">
                  Tidak ingat pasti tidak masalah — perkiraan saja. Petugas dapat menanyakan
                  kembali.
                </p>
                <label className="field">
                  <span>
                    Tanggal kejadian <em className="opt">(boleh perkiraan)</em>
                  </span>
                  <input
                    className="input"
                    type="date"
                    value={v.date}
                    onChange={(e) => set("date", e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>
                    Perkiraan waktu <em className="opt">(opsional)</em>
                  </span>
                  <input
                    className="input"
                    type="time"
                    value={v.time}
                    onChange={(e) => set("time", e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Lokasi</span>
                  <select
                    className="select"
                    value={v.location}
                    onChange={(e) => set("location", e.target.value)}
                  >
                    {Object.entries(LOCATION_LABELS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>
                    Detail lokasi <em className="opt">(opsional)</em>
                  </span>
                  <input
                    className="input"
                    type="text"
                    maxLength={160}
                    value={v.detail}
                    onChange={(e) => set("detail", e.target.value)}
                    placeholder="Contoh: di belakang lab komputer"
                  />
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <h2>Tuliskan kronologinya.</h2>
                <p className="step-lede">
                  Apa yang terjadi, kapan dimulai, dan apakah terjadi berulang. Tulis sebisamu
                  dengan bahasamu sendiri.
                </p>
                <label className="field">
                  <span>Kronologi kejadian</span>
                  <textarea
                    className="textarea"
                    rows={7}
                    maxLength={4000}
                    value={v.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="Contoh: Setiap istirahat sejak minggu lalu, aku …"
                  />
                  <span className="hint">
                    Minimal 15 karakter. {v.description.trim().length}/4000.
                  </span>
                </label>
                <label className="field">
                  <span>Apakah kejadian masih berlangsung?</span>
                  <select
                    className="select"
                    value={v.ongoing}
                    onChange={(e) => set("ongoing", e.target.value)}
                  >
                    <option value="YES">Ya, masih berlangsung</option>
                    <option value="NO">Tidak, sudah berhenti</option>
                    <option value="UNKNOWN">Tidak tahu</option>
                  </select>
                </label>
                {v.ongoing === "YES" && (
                  <div className="pending-note">
                    <Clock3 size={18} aria-hidden="true" />
                    <div>
                      <b>Kejadian masih berlangsung</b>
                      <p>
                        Laporanmu akan ditandai untuk pemeriksaan lebih cepat. Jika sedang dalam
                        bahaya, temui guru atau orang dewasa tepercaya sekarang.
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {step === 4 && (
              <>
                <h2>Siapa saja yang terlibat?</h2>
                <p className="step-lede">
                  Opsional. Boleh menuliskan nama panggilan, kelas, atau ciri-ciri — sebisamu
                  saja.
                </p>
                <label className="checkline">
                  <input
                    type="checkbox"
                    checked={v.involvedUnknown}
                    onChange={(e) => set("involvedUnknown", e.target.checked)}
                  />
                  <span>Saya tidak mengetahui identitas pihak yang terlibat.</span>
                </label>
                {!v.involvedUnknown && (
                  <label className="field">
                    <span>
                      Informasi pihak terkait <em className="opt">(opsional)</em>
                    </span>
                    <textarea
                      className="textarea"
                      rows={4}
                      maxLength={400}
                      value={v.involved}
                      onChange={(e) => set("involved", e.target.value)}
                      placeholder="Contoh: kakak kelas XI yang sering berada di depan kantin …"
                    />
                    <span className="hint">
                      Informasi ini hanya dapat dibaca petugas berwenang dan digunakan untuk
                      pemeriksaan.
                    </span>
                  </label>
                )}
              </>
            )}

            {step === 5 && (
              <>
                <h2>Ada bukti pendukung?</h2>
                <p className="step-lede">
                  Unggah berkas (foto atau dokumen) belum dapat dilakukan pada versi ini.
                </p>
                <div className="pending-note" style={{ marginTop: "var(--s4)" }}>
                  <Paperclip size={18} aria-hidden="true" />
                  <div>
                    <b>Unggah bukti menyusul di rilis berikutnya</b>
                    <p>
                      Untuk sekarang, simpan buktimu dengan baik — tangkapan layar, pesan, atau
                      catatan. Kamu dapat menyerahkannya langsung kepada petugas melalui kanal
                      aman saat pemeriksaan, atau memberi tahu petugas lewat percakapan di halaman
                      cek laporan.
                    </p>
                  </div>
                </div>
                <p className="hint" style={{ marginTop: "var(--s3)" }}>
                  Petugas akan menghubungimu melalui percakapan rahasia bila bukti dibutuhkan.
                </p>
              </>
            )}

            {step === 6 && (
              <>
                <h2>Pilih identitasmu.</h2>
                <p className="step-lede">
                  Dua pilihan ini diperlakukan sama rahasia. Perbedaannya hanya pada siapa yang
                  boleh membuka identitasmu.
                </p>
                <div className="choices" role="radiogroup" aria-label="Pilihan identitas">
                  <label className={`choice ${v.identity === "ANON" ? "checked" : ""}`}>
                    <input
                      type="radio"
                      name="identity"
                      checked={v.identity === "ANON"}
                      onChange={() => set("identity", "ANON")}
                    />
                    <span className="mark" aria-hidden="true" />
                    <span>
                      <b>
                        <UserRoundX size={15} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }} />
                        Anonim sepenuhnya
                      </b>
                      <p>
                        Tidak ada nama, kelas, atau kontak yang disimpan. Tidak ada yang dapat
                        menghubungimu langsung — komunikasi tetap berjalan lewat kode aksesmu.
                      </p>
                    </span>
                  </label>
                  <label className={`choice ${v.identity === "VOLUNTARY" ? "checked" : ""}`}>
                    <input
                      type="radio"
                      name="identity"
                      checked={v.identity === "VOLUNTARY"}
                      onChange={() => set("identity", "VOLUNTARY")}
                    />
                    <span className="mark" aria-hidden="true" />
                    <span>
                      <b>
                        <LockKeyhole size={15} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }} />
                        Identitas sukarela
                      </b>
                      <p>
                        Identitasmu disimpan terpisah dari isi laporan dan hanya dapat dibuka
                        petugas dengan izin khusus. Membantu petugas menghubungimu untuk
                        pendampingan.
                      </p>
                    </span>
                  </label>
                </div>
                {v.identity === "VOLUNTARY" && (
                  <>
                    <label className="field">
                      <span>Nama</span>
                      <input
                        className="input"
                        type="text"
                        maxLength={100}
                        value={v.name}
                        onChange={(e) => set("name", e.target.value)}
                        autoComplete="off"
                      />
                    </label>
                    <label className="field">
                      <span>
                        Kelas <em className="opt">(opsional)</em>
                      </span>
                      <input
                        className="input"
                        type="text"
                        maxLength={40}
                        value={v.className}
                        onChange={(e) => set("className", e.target.value)}
                        autoComplete="off"
                      />
                    </label>
                    <label className="field">
                      <span>
                        Kontak yang bisa dihubungi <em className="opt">(opsional)</em>
                      </span>
                      <input
                        className="input"
                        type="text"
                        maxLength={100}
                        value={v.contact}
                        onChange={(e) => set("contact", e.target.value)}
                        placeholder="Contoh: nomor WA teman yang kamu percaya"
                        autoComplete="off"
                      />
                    </label>
                    <span className="hint">
                      Disimpan terpisah dan dicatat kapan kamu memberikan persetujuan ini.
                    </span>
                  </>
                )}
              </>
            )}

            {step === 7 && (
              <>
                <h2>Periksa sebelum mengirim.</h2>
                <p className="step-lede">
                  Setelah terkirim, isi laporan tidak dapat diubah. Kamu masih dapat menambahkan
                  informasi lewat percakapan.
                </p>
                <dl className="review-list">
                  <div>
                    <dt>Jenis laporan</dt>
                    <dd>{v.reportType ? REPORT_TYPE_LABELS[v.reportType] : "—"}</dd>
                  </div>
                  <div>
                    <dt>Jenis kejadian</dt>
                    <dd>{v.types.map((t) => BULLYING_TYPE_LABELS[t]).join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Waktu</dt>
                    <dd>
                      {v.date || "tanggal tidak diisi"}
                      {v.time ? ` · ${v.time}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>
                      {LOCATION_LABELS[v.location] ?? v.location}
                      {v.detail ? ` — ${v.detail}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt>Pihak terkait</dt>
                    <dd>
                      {v.involvedUnknown
                        ? "Tidak diketahui"
                        : v.involved.trim() || "Tidak diisi"}
                    </dd>
                  </div>
                  <div>
                    <dt>Bukti</dt>
                    <dd>Diserahkan melalui petugas (fitur unggah menyusul)</dd>
                  </div>
                  <div>
                    <dt>Identitas</dt>
                    <dd>{v.identity === "ANON" ? "Anonim sepenuhnya" : `Sukarela — ${v.name}`}</dd>
                  </div>
                </dl>

                <label className="checkline">
                  <input
                    type="checkbox"
                    checked={v.consent}
                    onChange={(e) => set("consent", e.target.checked)}
                  />
                  <span>
                    Saya memahami bahwa laporan ini akan diterima petugas berwenang SMK YPM 14
                    Sumobito. Informasi yang saya sampaikan akan dijaga kerahasiaannya dan
                    digunakan untuk pemeriksaan serta perlindungan warga sekolah.
                  </span>
                </label>
              </>
            )}

            {err && (
              <p className="form-alert" role="alert">
                <CircleAlert size={17} aria-hidden="true" />
                {err}
              </p>
            )}

            <div className="wizard-nav">
              {step > 0 ? (
                <button className="btn btn-ghost" onClick={() => go(step - 1)}>
                  <ArrowLeft size={16} aria-hidden="true" /> Kembali
                </button>
              ) : (
                <Link className="btn btn-ghost" to="/">
                  <ArrowLeft size={16} aria-hidden="true" /> Batal
                </Link>
              )}
              {step < STEP_TITLES.length - 1 ? (
                <button className="btn btn-primary" disabled={!stepValid(step)} onClick={() => go(step + 1)}>
                  Lanjut <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={busy || !stepValid(7)}
                  onClick={submit}
                >
                  {busy ? "Mengirim…" : "Kirim laporan"} <Send size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        </div>

        <p className="hint" style={{ textAlign: "center", marginTop: "var(--s4)" }}>
          <Info size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
          Jawabanmu hanya tersimpan saat kamu menekan "Kirim laporan" — tidak ada draft yang
          tertinggal di perangkat ini.
        </p>
      </div>
    </PublicShell>
  );
}

function Receipt({ created }: { created: Created }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState<"" | "num" | "code">("");

  async function copy(text: string, which: "num" | "code") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(which);
    setTimeout(() => setCopied(""), 1800);
  }

  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <section className="panel receipt" aria-live="polite">
          <div className="ok-ring">
            <Check size={30} strokeWidth={2.4} aria-hidden="true" />
          </div>
          <h1>Laporan berhasil dikirim.</h1>
          <p className="thanks">
            Terima kasih sudah berani bersuara. Simpan dua informasi berikut di tempat aman —
            keduanya dibutuhkan untuk membuka percakapan dan memantau perkembangan.
          </p>

          <div className="code-block">
            <label htmlFor="no-laporan">Nomor laporan</label>
            <div className="code-value">
              <span>{created.reportNumber}</span>
              <button
                className="btn btn-ghost"
                style={{ minHeight: 40, color: "#7fb8ff", padding: "8px 12px" }}
                onClick={() => copy(created.reportNumber, "num")}
              >
                {copied === "num" ? <Check size={16} /> : <Copy size={16} aria-hidden="true" />}
                {copied === "num" ? "Tersalin" : "Salin"}
              </button>
            </div>
          </div>

          <div className="code-block">
            <label htmlFor="kode">Kode akses rahasia</label>
            <div className={`code-value ${revealed ? "revealed" : ""}`}>
              <span className={revealed ? "" : "hidden-code"} aria-hidden={!revealed}>
                {revealed ? created.accessToken : "•".repeat(Math.min(created.accessToken.length, 22))}
              </span>
              <button
                className="btn btn-ghost"
                style={{ minHeight: 40, color: "#7fb8ff", padding: "8px 12px" }}
                onClick={() => setRevealed((r) => !r)}
                aria-pressed={revealed}
              >
                {revealed ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                {revealed ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
            <div className="code-actions">
              <button
                className="btn btn-secondary"
                style={{ minHeight: 44 }}
                onClick={() => copy(created.accessToken, "code")}
                disabled={!revealed}
              >
                {copied === "code" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied === "code" ? "Kode tersalin" : "Salin kode"}
              </button>
              <Link className="btn btn-primary" to="/cek-laporan" state={{ num: created.reportNumber }}>
                Lanjut ke pelacakan <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <p className="code-warning">
              <CircleAlert size={15} aria-hidden="true" />
              Kode ini hanya tampil sekali dan tidak dapat ditampilkan ulang oleh petugas.
              Jangan bagikan kepada siapa pun — nomor laporan saja tidak cukup untuk membuka
              laporanmu.
            </p>
          </div>

          <p className="micro ink-3" style={{ marginTop: "var(--s5)" }}>
            <FilePlus2 size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
            Status awal: laporan diterima. Petugas akan melakukan pemeriksaan awal sesuai
            standar layanan sekolah.
          </p>
        </section>
        <p className="micro ink-3" style={{ textAlign: "center", marginTop: "var(--s3)" }}>
          <ShieldCheck size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
          Laporanmu telah masuk ke antrean pemeriksaan yang dijaga.
        </p>
      </div>
    </PublicShell>
  );
}
