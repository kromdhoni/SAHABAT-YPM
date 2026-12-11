import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleAlert,
  Eye,
  Info,
  LockKeyhole,
  MessageSquareLock,
  NotebookPen,
  Send,
  ShieldQuestion,
  UserRound,
} from "lucide-react";
import { AdminShell } from "../components/Layout";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { api } from "../api";
import { auth } from "../firebase";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
  formatDate,
  statusLabel,
} from "../lib/labels";
import {
  CAN_CHANGE_STATUS,
  CAN_SEND_MESSAGES,
  CAN_VIEW_PRIVATE,
  ROLE_LABELS,
  currentStaff,
  type Staff,
} from "../lib/staff";

interface DetailMessage {
  message: string;
  senderType: string;
  visibility: string;
  createdAt: string | null;
}

interface DetailNote {
  description: string;
  createdByLabel?: string | null;
  createdAt: string | null;
}

interface Detail {
  report: {
    id: string;
    reportNumber: string;
    reportType?: string;
    bullyingTypes?: string[];
    incidentDate?: string | null;
    incidentTime?: string | null;
    location?: string | null;
    locationDetail?: string | null;
    description: string;
    isOngoing?: boolean;
    involved?: string | null;
    priority?: string | null;
    status: string;
    publicMessage?: string | null;
    identityProvided?: boolean;
    createdAt: string | null;
    updatedAt?: string | null;
  };
  messages: DetailMessage[];
  notes: DetailNote[];
}

interface PrivateIdentity {
  reporterName?: string;
  studentClass?: string | null;
  contact?: string | null;
  consentRecordedAt?: string | null;
}

const TABS = ["Kejadian", "Komunikasi", "Identitas sukarela", "Catatan internal", "Tindak lanjut"] as const;

export default function ReportDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Kejadian");
  const tablistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentStaff().then((s) => {
      if (!s) {
        nav("/admin/login", { replace: true });
        return;
      }
      setStaff(s);
    });
    void (async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        const d = await api<Detail>(`/admin/reports/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setDetail(d);
      } catch (e) {
        setErr((e as Error).message);
      }
    })();
  }, [id, nav]);

  function onTabKey(e: React.KeyboardEvent, idx: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (idx + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next]);
    const buttons = tablistRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }

  return (
    <AdminShell email={staff?.email ?? ""} role={staff ? ROLE_LABELS[staff.role] : undefined}>
      <p style={{ marginTop: "var(--s4)" }}>
        <Link to="/admin/dashboard" className="small" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44 }}>
          <ArrowLeft size={14} aria-hidden="true" /> Kembali ke daftar
        </Link>
      </p>

      {err && (
        <p className="form-alert" role="alert">
          <CircleAlert size={17} aria-hidden="true" />
          {err}
        </p>
      )}
      {!detail && !err && <p className="ink-3 small mt-s4">Memuat detail laporan…</p>}

      {detail && (
        <>
          <div className="page-head" style={{ padding: "var(--s3) 0 0" }}>
            <div className="row row-between" style={{ alignItems: "flex-start" }}>
              <div>
                <h1 className="mono" style={{ fontSize: "1.5rem", letterSpacing: "0.02em" }}>
                  {detail.report.reportNumber}
                </h1>
                <div className="row" style={{ marginTop: 12 }}>
                  <StatusBadge status={detail.report.status} />
                  <PriorityBadge priority={detail.report.priority} />
                  {detail.report.isOngoing && (
                    <span className="badge badge-burgundy">Masih berlangsung</span>
                  )}
                </div>
                <p className="micro ink-3" style={{ marginTop: 10 }}>
                  Masuk {formatDate(detail.report.createdAt)} · diperbarui{" "}
                  {formatDate(detail.report.updatedAt)}
                </p>
              </div>
            </div>
          </div>

          <StatusEditor detail={detail} staff={staff} onUpdated={(d) => setDetail(d)} />

          <div className="tabs" role="tablist" aria-label="Bagian detail laporan" ref={tablistRef}>
            {TABS.map((t, i) => (
              <button
                key={t}
                role="tab"
                id={`tab-${i}`}
                aria-selected={tab === t}
                aria-controls={`panel-${i}`}
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                {t}
              </button>
            ))}
          </div>

          <div
            className="tab-panel"
            role="tabpanel"
            id={`panel-${TABS.indexOf(tab)}`}
            aria-labelledby={`tab-${TABS.indexOf(tab)}`}
          >
            {tab === "Kejadian" && <IncidentTab detail={detail} />}
            {tab === "Komunikasi" && <CommsTab detail={detail} staff={staff} />}
            {tab === "Identitas sukarela" && <IdentityTab detail={detail} staff={staff} />}
            {tab === "Catatan internal" && <NotesTab detail={detail} onUpdated={setDetail} />}
            {tab === "Tindak lanjut" && (
              <div className="soon">
                <Info size={18} aria-hidden="true" />
                <span>
                  Modul tindak lanjut terdokumentasi (rencana perlindungan, pendampingan, hasil)
                  sedang dikembangkan pada modul penanganan kasus. Gunakan catatan internal untuk
                  mendokumentasikan langkah yang sudah diambil.
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </AdminShell>
  );
}

function StatusEditor({
  detail,
  staff,
  onUpdated,
}: {
  detail: Detail;
  staff: Staff | null;
  onUpdated: (d: Detail) => void;
}) {
  const [status, setStatus] = useState(detail.report.status);
  const [publicMessage, setPublicMessage] = useState(detail.report.publicMessage ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);
  const allowed = !!staff && CAN_CHANGE_STATUS.includes(staff.role);
  const disabled = !allowed;

  async function save() {
    setBusy(true);
    setErr("");
    setOk(false);
    try {
      const token = await auth.currentUser?.getIdToken();
      await api(`/admin/reports/${detail.report.id}/status`, {
        method: "PATCH",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify({ status, publicMessage: publicMessage.trim() || null }),
      });
      setOk(true);
      onUpdated({
        ...detail,
        report: { ...detail.report, status, publicMessage: publicMessage.trim() || null },
      });
      setTimeout(() => setOk(false), 2500);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel step-panel" style={{ padding: "var(--s4)" }} aria-label="Perbarui status">
      <h2 style={{ fontSize: "var(--fs-h3)", marginBottom: 4 }}>
        <UserRound size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
        Status dan pesan kepada pelapor
      </h2>
      <p className="micro ink-3">
        Pesan inilah yang dilihat siswa di halaman pelacakan. Gunakan bahasa yang menenangkan
        tanpa detail sensitif.
      </p>
      <div className="filters" style={{ marginTop: "var(--s3)" }}>
        <label className="visually-hidden" htmlFor="status-select">
          Status laporan
        </label>
        <select
          id="status-select"
          className="select"
          value={status}
          disabled={disabled}
          onChange={(e) => setStatus(e.target.value)}
        >
          {Object.entries(STATUS_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <label className="visually-hidden" htmlFor="public-message">
          Pesan kepada pelapor
        </label>
        <input
          id="public-message"
          className="input"
          type="text"
          maxLength={300}
          disabled={disabled}
          value={publicMessage}
          onChange={(e) => setPublicMessage(e.target.value)}
          placeholder="Contoh: Kami sedang memeriksa laporanmu. Kamu tidak sendiri."
        />
        <button className="btn btn-primary" disabled={disabled || busy} onClick={save} style={{ flex: "0 0 auto" }}>
          {busy ? "Menyimpan…" : ok ? "Tersimpan ✓" : "Perbarui"}
        </button>
      </div>
      {disabled && (
        <p className="hint" style={{ marginTop: "var(--s2)" }}>
          Peran {staff ? ROLE_LABELS[staff.role] : ""} tidak memiliki izin mengubah status.
        </p>
      )}
      {err && (
        <p className="field-error">
          <ShieldQuestion size={15} aria-hidden="true" /> {err}
        </p>
      )}
    </section>
  );
}

function IncidentTab({ detail }: { detail: Detail }) {
  const r = detail.report;
  return (
    <div className="panel" style={{ padding: "var(--s4)" }}>
      <dl className="kv" style={{ marginTop: 0 }}>
        <div>
          <dt>Jenis pelapor</dt>
          <dd>{r.reportType ? REPORT_TYPE_LABELS[r.reportType] ?? r.reportType : "—"}</dd>
        </div>
        <div>
          <dt>Kategori kejadian</dt>
          <dd>{(r.bullyingTypes ?? []).map((t) => BULLYING_TYPE_LABELS[t] ?? t).join(", ") || "—"}</dd>
        </div>
        <div>
          <dt>Waktu kejadian</dt>
          <dd>
            {r.incidentDate || "tidak diisi"}
            {r.incidentTime ? ` · ${r.incidentTime}` : ""}
          </dd>
        </div>
        <div>
          <dt>Lokasi</dt>
          <dd>
            {r.location ? LOCATION_LABELS[r.location] ?? r.location : "—"}
            {r.locationDetail ? ` — ${r.locationDetail}` : ""}
          </dd>
        </div>
        <div>
          <dt>Masih berlangsung</dt>
          <dd>{r.isOngoing ? "Ya" : "Tidak / tidak diketahui"}</dd>
        </div>
        <div>
          <dt>Pihak terkait</dt>
          <dd>{r.involved?.trim() || "Tidak diisi pelapor"}</dd>
        </div>
      </dl>
      <h3 style={{ fontSize: "var(--fs-h3)", margin: "var(--s4) 0 var(--s2)" }}>Kronologi dari pelapor</h3>
      <p
        style={{
          background: "var(--green-faint)",
          border: "1px solid var(--line)",
          borderRadius: "var(--r-m)",
          padding: "var(--s3) var(--s4)",
          whiteSpace: "pre-wrap",
          fontSize: "var(--fs-small)",
          lineHeight: 1.7,
          color: "var(--ink)",
        }}
      >
        {r.description}
      </p>
      <p className="micro ink-3" style={{ marginTop: "var(--s2)" }}>
        Kronologi asli tidak boleh diubah. Koreksi dan hasil pemeriksaan ditulis sebagai catatan
        terpisah.
      </p>
    </div>
  );
}

function CommsTab({ detail, staff }: { detail: Detail; staff: Staff | null }) {
  const [msg, setMsg] = useState("");
  const [visibility, setVisibility] = useState<"REPORTER_VISIBLE" | "INTERNAL_ONLY">("REPORTER_VISIBLE");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const allowed = !!staff && CAN_SEND_MESSAGES.includes(staff.role);

  async function send() {
    setBusy(true);
    setErr("");
    try {
      const token = await auth.currentUser?.getIdToken();
      await api(`/admin/reports/${detail.report.id}/messages`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify({ message: msg.trim(), visibility }),
      });
      setMsg("");
      window.location.reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel" style={{ padding: "var(--s4)" }}>
      <h3 style={{ fontSize: "var(--fs-h3)", margin: 0 }}>
        <MessageSquareLock size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
        Percakapan
      </h3>
      <p className="micro ink-3" style={{ marginTop: 4 }}>
        Pesan kepada pelapor selalu memakai identitas generik "Petugas SAHABAT YPM". Pesan
        internal tidak pernah terlihat pelapor.
      </p>
      {detail.messages.length === 0 ? (
        <p className="micro ink-3" style={{ marginTop: "var(--s3)" }}>
          Belum ada pesan pada laporan ini.
        </p>
      ) : (
        <div className="thread">
          {detail.messages.map((m, i) => {
            const internal = m.visibility === "INTERNAL_ONLY";
            const mine = m.senderType === "REPORTER";
            return (
              <div key={i} className={`msg ${internal ? "msg-internal" : mine ? "msg-me" : "msg-staff"}`}>
                <div className="msg-meta">
                  <span className="who">{mine ? "Pelapor" : internal ? "Internal" : "Petugas"}</span>
                  {internal && <span aria-hidden="true">·</span>}
                  {internal && <span>tidak terlihat pelapor</span>}
                  <span aria-hidden="true">·</span>
                  <span>{formatDate(m.createdAt)}</span>
                </div>
                {m.message}
              </div>
            );
          })}
        </div>
      )}

      <label className="field">
        <span>Pesan baru</span>
        <textarea
          className="textarea"
          rows={3}
          maxLength={1500}
          value={msg}
          disabled={!allowed}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={allowed ? "Tulis dengan bahasa yang menenangkan…" : "Peranmu tidak dapat mengirim pesan."}
        />
      </label>
      <div className="row row-between" style={{ marginTop: "var(--s2)" }}>
        <label className="row" style={{ gap: 9, fontSize: "var(--fs-small)", color: "var(--ink-2)" }}>
          <input
            type="checkbox"
            checked={visibility === "INTERNAL_ONLY"}
            disabled={!allowed}
            onChange={(e) => setVisibility(e.target.checked ? "INTERNAL_ONLY" : "REPORTER_VISIBLE")}
            style={{ accentColor: "var(--green)", width: 18, height: 18 }}
          />
          Catat sebagai pesan internal (tidak terlihat pelapor)
        </label>
        <button className="btn btn-primary" disabled={!allowed || busy || msg.trim().length < 2} onClick={send}>
          {busy ? "Mengirim…" : "Kirim"} <Send size={15} aria-hidden="true" />
        </button>
      </div>
      {err && (
        <p className="field-error">
          <ShieldQuestion size={15} aria-hidden="true" /> {err}
        </p>
      )}
    </div>
  );
}

function IdentityTab({ detail, staff }: { detail: Detail; staff: Staff | null }) {
  const [identity, setIdentity] = useState<PrivateIdentity | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const allowed = !!staff && CAN_VIEW_PRIVATE.includes(staff.role);

  async function open() {
    setBusy(true);
    setErr("");
    try {
      const token = await auth.currentUser?.getIdToken();
      const r = await api<{ identity: PrivateIdentity | null }>(`/admin/reports/${detail.report.id}/private`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setIdentity(r.identity);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!detail.report.identityProvided) {
    return (
      <div className="panel" style={{ padding: "var(--s4)" }}>
        <div className="soon" style={{ marginTop: 0 }}>
          <Eye size={18} aria-hidden="true" />
          <span>
            Pelapor memilih <strong>anonim sepenuhnya</strong>. Tidak ada dokumen identitas pada
            laporan ini — dan itu tidak akan pernah diminta.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="panel" style={{ padding: "var(--s4)" }}>
      <h3 style={{ fontSize: "var(--fs-h3)", margin: 0 }}>
        <LockKeyhole size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
        Dokumen identitas sukarela
      </h3>
      <p className="micro ink-3" style={{ marginTop: 4 }}>
        Akses terbatas pada peran tertentu dan setiap pembukaan dicatat dalam jejak audit.
      </p>
      {!identity ? (
        <>
          {err && (
            <p className="field-error">
              <ShieldQuestion size={15} aria-hidden="true" /> {err}
            </p>
          )}
          <button className="btn btn-secondary mt-s3" disabled={!allowed || busy} onClick={open}>
            {busy ? "Membuka…" : "Buka identitas (tercatat di audit)"}
          </button>
          {!allowed && (
            <p className="hint">
              Peran {staff ? ROLE_LABELS[staff.role] : ""} tidak memiliki izin membuka identitas.
            </p>
          )}
        </>
      ) : (
        <dl className="kv mt-s3">
          <div>
            <dt>Nama</dt>
            <dd>{identity.reporterName ?? "—"}</dd>
          </div>
          <div>
            <dt>Kelas</dt>
            <dd>{identity.studentClass || "—"}</dd>
          </div>
          <div>
            <dt>Kontak</dt>
            <dd>{identity.contact || "—"}</dd>
          </div>
          <div>
            <dt>Persetujuan dicatat</dt>
            <dd>{formatDate(identity.consentRecordedAt)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

function NotesTab({ detail, onUpdated }: { detail: Detail; onUpdated: (d: Detail) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function add() {
    setBusy(true);
    setErr("");
    try {
      const token = await auth.currentUser?.getIdToken();
      await api(`/admin/reports/${detail.report.id}/notes`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify({ description: note.trim() }),
      });
      setNote("");
      const d = await api<Detail>(`/admin/reports/${detail.report.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      onUpdated(d);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel" style={{ padding: "var(--s4)" }}>
      <h3 style={{ fontSize: "var(--fs-h3)", margin: 0 }}>
        <NotebookPen size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
        Catatan pemeriksaan internal
      </h3>
      <p className="micro ink-3" style={{ marginTop: 4 }}>
        Tidak pernah terlihat pelapor. Catatan bersifat tambah — koreksi atas kronologi ditulis
        sebagai catatan baru, bukan mengubah kronologi asli.
      </p>
      {detail.notes.length === 0 ? (
        <p className="micro ink-3" style={{ marginTop: "var(--s3)" }}>
          Belum ada catatan.
        </p>
      ) : (
        <div style={{ marginTop: "var(--s3)" }}>
          {detail.notes.map((n, i) => (
            <div className="note-item" key={i}>
              <div className="meta">
                {formatDate(n.createdAt)}
                {n.createdByLabel ? ` · ${n.createdByLabel}` : ""}
              </div>
              <p>{n.description}</p>
            </div>
          ))}
        </div>
      )}
      <label className="field">
        <span>Tulis catatan</span>
        <textarea
          className="textarea"
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: hasil pemeriksaan awal, rencana verifikasi, atau koreksi atas informasi…"
        />
      </label>
      {err && (
        <p className="field-error">
          <ShieldQuestion size={15} aria-hidden="true" /> {err}
        </p>
      )}
      <button className="btn btn-primary mt-s2" disabled={busy || note.trim().length < 3} onClick={add}>
        {busy ? "Menyimpan…" : "Simpan catatan"} <NotebookPen size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
