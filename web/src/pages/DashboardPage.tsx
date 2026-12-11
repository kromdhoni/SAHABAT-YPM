import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, Inbox, Search } from "lucide-react";
import { AdminShell } from "../components/Layout";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { api } from "../api";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  PRIORITY_LABELS,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
  formatDate,
  statusLabel,
} from "../lib/labels";
import { ROLE_LABELS, currentStaff, type Staff } from "../lib/staff";

interface Row {
  id: string;
  reportNumber: string;
  priority?: string | null;
  status: string;
  createdAt: string | null;
  bullyingTypes?: string[];
  reportType?: string | null;
  location?: string | null;
}

const ACTIVE_STATUSES = ["TRIAGE", "NEED_INFO", "VERIFICATION", "ACTION", "FOLLOW_UP"];

export default function DashboardPage() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fPriority, setFPriority] = useState("");
  const [fType, setFType] = useState("");
  const nav = useNavigate();

  useEffect(() => {
    currentStaff().then((s) => {
      if (!s) {
        nav("/admin/login", { replace: true });
        return;
      }
      setStaff(s);
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load() {
    setBusy(true);
    setErr("");
    try {
      const token = await (await import("../firebase")).auth.currentUser?.getIdToken();
      const r = await api<{ reports: Row[] }>("/admin/reports", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setRows(r.reports);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (q && !r.reportNumber.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (fStatus && r.status !== fStatus) return false;
        if (fPriority && r.priority !== fPriority) return false;
        if (fType && !(r.bullyingTypes ?? []).includes(fType)) return false;
        return true;
      }),
    [rows, q, fStatus, fPriority, fType]
  );

  const stats = useMemo(
    () => ({
      total: rows.length,
      baru: rows.filter((r) => r.status === "NEW").length,
      p1: rows.filter((r) => r.priority === "P1").length,
      aktif: rows.filter((r) => ACTIVE_STATUSES.includes(r.status)).length,
      info: rows.filter((r) => r.status === "NEED_INFO").length,
      selesai: rows.filter((r) => r.status === "RESOLVED" || r.status === "CLOSED").length,
    }),
    [rows]
  );

  return (
    <AdminShell email={staff?.email ?? ""} role={staff ? ROLE_LABELS[staff.role] : undefined}>
      <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
        <div className="row row-between" style={{ alignItems: "flex-end" }}>
          <div>
            <h1>Dashboard petugas</h1>
            <p className="lede">
              Daftar laporan terbatas sesuai kewenangan akunmu. Setiap akses detail tercatat
              dalam jejak audit.
            </p>
          </div>
          <button className="btn btn-secondary" onClick={load} disabled={busy}>
            {busy ? "Memuat…" : "Muat ulang"}
          </button>
        </div>
      </div>

      <div className="stat-strip" aria-label="Ringkasan laporan">
        <div className="stat">
          <b>{stats.total}</b>
          <span>Total laporan (100 terbaru)</span>
        </div>
        <div className="stat">
          <b className={stats.baru > 0 ? "attention" : ""}>{stats.baru}</b>
          <span>Laporan baru, belum diperiksa</span>
        </div>
        <div className="stat">
          <b className={stats.p1 > 0 ? "attention" : ""}>{stats.p1}</b>
          <span>Prioritas P1 darurat</span>
        </div>
        <div className="stat">
          <b>{stats.aktif}</b>
          <span>Sedang ditangani</span>
        </div>
        <div className="stat">
          <b>{stats.info}</b>
          <span>Menunggu informasi pelapor</span>
        </div>
        <div className="stat">
          <b>{stats.selesai}</b>
          <span>Penanganan selesai/ditutup</span>
        </div>
      </div>

      <div className="filters" aria-label="Filter daftar laporan">
        <label className="visually-hidden" htmlFor="f-q">
          Cari nomor laporan
        </label>
        <input
          id="f-q"
          className="input search"
          type="search"
          placeholder="Cari nomor laporan…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label className="visually-hidden" htmlFor="f-status">
          Filter status
        </label>
        <select id="f-status" className="select" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="">Semua status</option>
          {Object.entries(STATUS_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <label className="visually-hidden" htmlFor="f-priority">
          Filter prioritas
        </label>
        <select id="f-priority" className="select" value={fPriority} onChange={(e) => setFPriority(e.target.value)}>
          <option value="">Semua prioritas</option>
          {Object.entries(PRIORITY_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {id} · {label}
            </option>
          ))}
        </select>
        <label className="visually-hidden" htmlFor="f-type">
          Filter jenis kejadian
        </label>
        <select id="f-type" className="select" value={fType} onChange={(e) => setFType(e.target.value)}>
          <option value="">Semua jenis kejadian</option>
          {Object.entries(BULLYING_TYPE_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {err && (
        <p className="form-alert" role="alert" style={{ marginBottom: "var(--s3)" }}>
          <CircleAlert size={17} aria-hidden="true" />
          {err}
        </p>
      )}

      <div className="table-wrap mt-s3">
        <table className="data">
          <thead>
            <tr>
              <th>Nomor</th>
              <th>Masuk</th>
              <th>Jenis laporan</th>
              <th>Kategori</th>
              <th>Lokasi</th>
              <th>Urgensi</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {busy && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="table-empty">
                  Memuat daftar laporan…
                </td>
              </tr>
            )}
            {!busy && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="table-empty">
                  <Inbox size={22} aria-hidden="true" style={{ margin: "0 auto 8px", color: "var(--line-2)" }} />
                  {rows.length === 0
                    ? "Belum ada laporan yang dapat kamu lihat."
                    : "Tidak ada laporan yang cocok dengan filter."}
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr
                key={r.id}
                className="rowlink"
                tabIndex={0}
                onClick={() => nav(`/admin/laporan/${r.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") nav(`/admin/laporan/${r.id}`);
                }}
              >
                <td className="mono" style={{ fontWeight: 600 }}>
                  {r.reportNumber}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>{formatDate(r.createdAt)}</td>
                <td>{r.reportType ? REPORT_TYPE_LABELS[r.reportType] ?? r.reportType : "—"}</td>
                <td>
                  {(r.bullyingTypes ?? [])
                    .map((t) => BULLYING_TYPE_LABELS[t] ?? t)
                    .join(", ") || "—"}
                </td>
                <td>{r.location ? LOCATION_LABELS[r.location] ?? r.location : "—"}</td>
                <td>
                  <PriorityBadge priority={r.priority} />
                </td>
                <td>
                  <StatusBadge status={r.status} />
                  <span className="visually-hidden">{statusLabel(r.status)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="micro ink-3" style={{ marginTop: "var(--s3)" }}>
        <Search size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        Menampilkan {filtered.length} dari {rows.length} laporan. Pemfilteran periode, penugasan
        kasus, statistik lanjutan, dan ekspor PDF/Excel menyusul pada rilis berikutnya.
      </p>
    </AdminShell>
  );
}
