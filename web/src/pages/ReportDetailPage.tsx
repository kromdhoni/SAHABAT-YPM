import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleAlert,
  Info,
  LockKeyhole,
  MessageSquareLock,
  NotebookPen,
  Send,
  ShieldQuestion,
  UserCheck,
  UserRound,
} from "lucide-react";
import { AdminShell } from "../components/Layout";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import {
  assignReport,
  getAdminReportDetail,
  getStaffUsers,
  updateReportStatus,
  sendAdminMessage,
  getPrivateIdentity,
  addCaseNote,
  formatDate,
  type StaffUser,
} from "../services/firestore";
import { auth } from "../firebase";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
} from "../lib/labels";
import {
  CAN_ASSIGN,
  CAN_CHANGE_STATUS,
  CAN_SEND_MESSAGES,
  CAN_VIEW_PRIVATE,
  ROLE_LABELS,
  currentStaff,
  type Staff,
} from "../lib/staff";

const TABS = ["Kejadian", "Komunikasi", "Identitas sukarela", "Catatan internal", "Tindak lanjut"] as const;

export default function ReportDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Kejadian");
  const tablistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) {
      setErr("ID laporan tidak valid.");
      return;
    }
    currentStaff().then((s) => {
      if (!s) {
        nav("/admin/login", { replace: true });
        return;
      }
      setStaff(s);
    });
    void (async () => {
      try {
        const d = await getAdminReportDetail(id);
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
                  {detail.reportNumber}
                </h1>
                <div className="row" style={{ marginTop: 12 }}>
                  <StatusBadge status={detail.status} />
                  <PriorityBadge priority={detail.priority} />
                  {detail.isOngoing && (
                    <span className="badge badge-burgundy">Masih berlangsung</span>
                  )}
                </div>
                <p className="micro ink-3" style={{ marginTop: 10 }}>
                  Masuk {formatDate(detail.createdAt)} · diperbarui {formatDate(detail.updatedAt)}
                </p>
              </div>
            </div>
          </div>

          <StatusEditor detail={detail} staff={staff} onUpdated={(d) => setDetail(d)} />

          <AssignPanel detail={detail} staff={staff} onUpdated={(d) => setDetail(d)} />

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
  detail: any;
  staff: Staff | null;
  onUpdated: (d: any) => void;
}) {
  const [status, setStatus] = useState(detail.status);
  const [publicMessage, setPublicMessage] = useState(detail.publicMessage ?? "");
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
      await updateReportStatus(detail.id, status, publicMessage.trim() || null);
      setOk(true);
      onUpdated({ ...detail, status, publicMessage: publicMessage.trim() || null });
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

function AssignPanel({
  detail,
  staff,
  onUpdated,
}: {
  detail: any;
  staff: Staff | null;
  onUpdated: (d: any) => void;
}) {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [selected, setSelected] = useState<string>(detail.assignedTo ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const allowed = !!staff && CAN_ASSIGN.includes(staff.role);

  useEffect(() => {
    setSelected(detail.assignedTo ?? "");
  }, [detail.assignedTo]);

  useEffect(() => {
    getStaffUsers()
      .then(setUsers)
      .catch(() => setUsers([]));
  }, []);

  async function save() {
    if (!staff) return;
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const target = users.find((u) => u.uid === selected) ?? null;
      await assignReport(
        detail.id,
        target ? target.uid : null,
        target ? target.displayName : null,
        staff.displayName || staff.email
      );
      const d = await getAdminReportDetail(detail.id);
      if (d) onUpdated(d);
      setMsg(target ? `Kasus ditugaskan kepada ${target.displayName}.` : "Penugasan dicabut.");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel step-panel" style={{ padding: "var(--s4)" }} aria-label="Penugasan kasus">
      <h2 style={{ fontSize: "var(--fs-h3)", marginBottom: 4 }}>
        <UserCheck size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
        Penugasan kasus
      </h2>
      <p className="micro ink-3">
        Saat ini:{" "}
        <b style={{ color: "var(--ink)" }}>{detail.assignedToLabel ?? "Belum ditugaskan"}</b>
        {detail.assignedAt && (
          <>
            {" "}· ditugaskan {formatDate(detail.assignedAt)}
            {detail.assignedByLabel ? ` oleh ${detail.assignedByLabel}` : ""}
          </>
        )}
      </p>
      <div className="filters" style={{ marginTop: "var(--s3)" }}>
        <label className="visually-hidden" htmlFor="assign-select">
          Pilih penanggung jawab
        </label>
        <select
          id="assign-select"
          className="select"
          value={selected}
          disabled={!allowed}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">— Belum ditugaskan / cabut tugas —</option>
          {users.map((u) => (
            <option key={u.uid} value={u.uid}>
              {u.displayName} — {ROLE_LABELS[u.role] ?? u.role}
            </option>
          ))}
        </select>
        <button className="btn btn-primary" disabled={!allowed || busy} onClick={save} style={{ flex: "0 0 auto" }}>
          {busy ? "Menyimpan…" : "Tugaskan"}
        </button>
      </div>
      {!allowed && (
        <p className="hint" style={{ marginTop: "var(--s2)" }}>
          Hanya Super Admin dan Koordinator yang dapat menugaskan kasus.
        </p>
      )}
      {allowed && users.length === 0 && (
        <p className="hint" style={{ marginTop: "var(--s2)" }}>
          Direktori petugas masih kosong. Tambahkan akun petugas (Super Admin) agar dapat dipilih di sini.
        </p>
      )}
      {msg && (
        <p className="hint" style={{ marginTop: "var(--s2)", color: "var(--blue-deep)", fontWeight: 600 }}>
          {msg}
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

function IncidentTab({ detail }: { detail: any }) {
  return (
    <div className="panel" style={{ padding: "var(--s4)" }}>
      <dl className="kv" style={{ marginTop: 0 }}>
        <div>
          <dt>Jenis pelapor</dt>
          <dd>{detail.reportType ? REPORT_TYPE_LABELS[detail.reportType] ?? detail.reportType : "—"}</dd>
        </div>
        <div>
          <dt>Kategori kejadian</dt>
          <dd>
            {(detail.bullyingTypes ?? [])
              .map((t: string) => BULLYING_TYPE_LABELS[t] ?? t)
              .join(", ") || "—"}
          </dd>
        </div>
        <div>
          <dt>Waktu kejadian</dt>
          <dd>
            {detail.incidentDate || "tidak diisi"}
            {detail.incidentTime ? ` · ${detail.incidentTime}` : ""}
          </dd>
        </div>
        <div>
          <dt>Lokasi</dt>
          <dd>
            {detail.location ? LOCATION_LABELS[detail.location] ?? detail.location : "—"}
            {detail.locationDetail ? ` — ${detail.locationDetail}` : ""}
          </dd>
        </div>
        <div>
          <dt>Masih berlangsung</dt>
          <dd>{detail.isOngoing ? "Ya" : "Tidak / tidak diketahui"}</dd>
        </div>
        <div>
          <dt>Pihak terkait</dt>
          <dd>{detail.involved?.trim() || "Tidak diisi pelapor"}</dd>
        </div>
        <div>
          <dt>Penanggung jawab kasus</dt>
          <dd>
            {detail.assignedToLabel ?? "Belum ditugaskan"}
            {detail.assignedAt ? ` (sejak ${formatDate(detail.assignedAt)})` : ""}
          </dd>
        </div>
      </dl>
      <h3 style={{ fontSize: "var(--fs-h3)", margin: "var(--s4) 0 var(--s2)" }}>
        Kronologi dari pelapor
      </h3>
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
        {detail.description}
      </p>
      <p className="micro ink-3" style={{ marginTop: "var(--s2)" }}>
        Kronologi asli tidak boleh diubah. Koreksi dan hasil pemeriksaan ditulis sebagai catatan
        terpisah.
      </p>
    </div>
  );
}

function CommsTab({ detail, staff }: { detail: any; staff: Staff | null }) {
  const [msg, setMsg] = useState("");
  const [visibility, setVisibility] = useState<"REPORTER_VISIBLE" | "INTERNAL_ONLY">("REPORTER_VISIBLE");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const allowed = !!staff && CAN_SEND_MESSAGES.includes(staff.role);

  async function send() {
    setBusy(true);
    setErr("");
    try {
      await sendAdminMessage(detail.id, msg.trim(), visibility);
      setMsg("");
      const d = await getAdminReportDetail(detail.id);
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
          {detail.messages.map((m: any, i: number) => {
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

function IdentityTab({ detail, staff }: { detail: any; staff: Staff | null }) {
  const [identity, setIdentity] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const allowed = !!staff && CAN_VIEW_PRIVATE.includes(staff.role);

  async function open() {
    setBusy(true);
    setErr("");
    try {
      const r = await getPrivateIdentity(detail.id);
      setIdentity(r);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!detail.identityProvided) {
    return (
      <div className="panel" style={{ padding: "var(--s4)" }}>
        <div className="soon" style={{ marginTop: 0 }}>
          <LockKeyhole size={18} aria-hidden="true" />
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

function NotesTab({ detail, onUpdated }: { detail: any; onUpdated: (d: any) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function add() {
    setBusy(true);
    setErr("");
    try {
      await addCaseNote(detail.id, note.trim());
      const d = await getAdminReportDetail(detail.id);
      onUpdated(d);
      setNote("");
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
          {detail.notes.map((n: any, i: number) => (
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
