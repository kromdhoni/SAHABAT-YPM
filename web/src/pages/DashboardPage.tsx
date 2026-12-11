import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, FileSpreadsheet, FileText, Inbox, Search } from "lucide-react";
import { AdminShell } from "../components/Layout";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import {
  getAdminReports,
  getStaffUsers,
  logExport,
  formatDate,
  statusLabel,
  type StaffUser,
} from "../services/firestore";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  PRIORITY_LABELS,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
} from "../lib/labels";
import {
  filterByPeriod,
  periodRange,
  PERIOD_OPTIONS,
  todayInputValue,
  type PeriodFilter,
} from "../lib/period";
import {
  exportAggregateCsv,
  exportOperationalCsv,
  printAggregatePdf,
  printOperationalPdf,
} from "../lib/export";
import { CAN_EXPORT_OPERATIONAL, ROLE_LABELS, currentStaff, type Staff } from "../lib/staff";

type Row = Awaited<ReturnType<typeof getAdminReports>>[number];

const ACTIVE_STATUSES = ["TRIAGE", "NEED_INFO", "VERIFICATION", "ACTION", "FOLLOW_UP"];

export default function DashboardPage() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [exportErr, setExportErr] = useState("");
  const [exportMsg, setExportMsg] = useState("");
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fPriority, setFPriority] = useState("");
  const [fType, setFType] = useState("");
  const [fAssignee, setFAssignee] = useState("");
  const [period, setPeriod] = useState<PeriodFilter>({
    preset: "all",
    from: todayInputValue(),
    to: todayInputValue(),
  });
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
      const [r, u] = await Promise.all([
        getAdminReports(500),
        getStaffUsers().catch(() => [] as StaffUser[]),
      ]);
      setRows(r);
      setUsers(u);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const periodRows = useMemo(() => filterByPeriod(rows, period), [rows, period]);
  const periodLabel = useMemo(() => periodRange(period).label, [period]);

  const assigneeOptions = useMemo(() => {
    const labels = new Set<string>();
    for (const u of users) labels.add(u.displayName);
    for (const r of rows) if (r.assignedToLabel) labels.add(r.assignedToLabel);
    return [...labels].sort((a, b) => a.localeCompare(b, "id"));
  }, [users, rows]);

  const filtered = useMemo(
    () =>
      periodRows.filter((r) => {
        if (q && !r.reportNumber.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (fStatus && r.status !== fStatus) return false;
        if (fPriority && r.priority !== fPriority) return false;
        if (fType && !(r.bullyingTypes ?? []).includes(fType)) return false;
        if (fAssignee === "__none" && r.assignedToLabel) return false;
        if (fAssignee && fAssignee !== "__none" && r.assignedToLabel !== fAssignee) return false;
        return true;
      }),
    [periodRows, q, fStatus, fPriority, fType, fAssignee]
  );

  const stats = useMemo(
    () => ({
      total: periodRows.length,
      baru: periodRows.filter((r) => r.status === "NEW").length,
      p1: periodRows.filter((r) => r.priority === "P1").length,
      aktif: periodRows.filter((r) => ACTIVE_STATUSES.includes(r.status)).length,
      info: periodRows.filter((r) => r.status === "NEED_INFO").length,
      selesai: periodRows.filter((r) => r.status === "RESOLVED" || r.status === "CLOSED").length,
    }),
    [periodRows]
  );

  const canExportOperational = !!staff && CAN_EXPORT_OPERATIONAL.includes(staff.role);

  async function doExport(kind: "csv-op" | "pdf-op" | "csv-ag" | "pdf-ag") {
    setExportErr("");
    setExportMsg("");
    const operational = kind.endsWith("-op");
    if (operational && !canExportOperational) {
      setExportErr("Peranmu tidak memiliki izin ekspor operasional. Gunakan ekspor evaluasi agregat.");
      return;
    }
    try {
      if (kind === "csv-op") {
        exportOperationalCsv(filtered, periodLabel);
        await logExport("EXPORT_OPERATIONAL_CSV", { period: periodLabel, count: filtered.length });
        setExportMsg(`Ekspor operasional CSV dibuat (${filtered.length} laporan). Dicatat di audit log.`);
      } else if (kind === "csv-ag") {
        exportAggregateCsv(periodRows, periodLabel);
        await logExport("EXPORT_AGGREGATE_CSV", { period: periodLabel, count: periodRows.length });
        setExportMsg(`Ekspor evaluasi agregat CSV dibuat dari ${periodRows.length} laporan pada periode.`);
      } else if (kind === "pdf-op") {
        if (!printOperationalPdf(filtered, periodLabel)) throw new Error("popup");
        await logExport("EXPORT_OPERATIONAL_PDF", { period: periodLabel, count: filtered.length });
        setExportMsg("Jendela cetak operasional dibuka — simpan sebagai PDF dari dialog cetak browser.");
      } else {
        if (!printAggregatePdf(periodRows, periodLabel)) throw new Error("popup");
        await logExport("EXPORT_AGGREGATE_PDF", { period: periodLabel, count: periodRows.length });
        setExportMsg("Jendela cetak evaluasi dibuka — simpan sebagai PDF dari dialog cetak browser.");
      }
    } catch (e) {
      setExportErr(
        (e as Error).message === "popup"
          ? "Browser memblokir jendela cetak. Izinkan popup untuk situs ini lalu coba lagi."
          : "Ekspor gagal diproses. Silakan coba lagi."
      );
    }
  }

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
          <span>Total laporan pada periode</span>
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
          enterKeyHint="search"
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

      <div className="filters" aria-label="Filter periode dan penanggung jawab" style={{ marginTop: "var(--s2)" }}>
        <label className="visually-hidden" htmlFor="f-period">
          Filter periode
        </label>
        <select
          id="f-period"
          className="select"
          value={period.preset}
          onChange={(e) => setPeriod((p) => ({ ...p, preset: e.target.value as PeriodFilter["preset"] }))}
        >
          {PERIOD_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {period.preset === "custom" && (
          <>
            <label className="visually-hidden" htmlFor="f-from">
              Dari tanggal
            </label>
            <input
              id="f-from"
              className="input"
              type="date"
              value={period.from}
              onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
            />
            <label className="visually-hidden" htmlFor="f-to">
              Sampai tanggal
            </label>
            <input
              id="f-to"
              className="input"
              type="date"
              value={period.to}
              onChange={(e) => setPeriod((p) => ({ ...p, to: e.target.value }))}
            />
          </>
        )}
        <label className="visually-hidden" htmlFor="f-assignee">
          Filter penanggung jawab
        </label>
        <select id="f-assignee" className="select" value={fAssignee} onChange={(e) => setFAssignee(e.target.value)}>
          <option value="">Semua penanggung jawab</option>
          <option value="__none">Belum ditugaskan</option>
          {assigneeOptions.map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="row row-between mt-s3" style={{ alignItems: "flex-start" }}>
        <p className="micro ink-3" style={{ maxWidth: "56ch" }}>
          Ekspor operasional mengikuti filter aktif ({filtered.length} laporan) dan hanya untuk
          Super Admin/Koordinator/Petugas. Ekspor evaluasi berisi agregat anonim per periode.
          Semua ekspor dicatat di audit log.
        </p>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-secondary" disabled={!canExportOperational || filtered.length === 0} onClick={() => doExport("csv-op")} title={canExportOperational ? undefined : "Peranmu tidak memiliki izin ekspor operasional"}>
            <FileSpreadsheet size={15} aria-hidden="true" /> CSV Operasional
          </button>
          <button className="btn btn-secondary" disabled={!canExportOperational || filtered.length === 0} onClick={() => doExport("pdf-op")} title={canExportOperational ? undefined : "Peranmu tidak memiliki izin ekspor operasional"}>
            <FileText size={15} aria-hidden="true" /> PDF Operasional
          </button>
          <button className="btn btn-secondary" disabled={periodRows.length === 0} onClick={() => doExport("csv-ag")}>
            <FileSpreadsheet size={15} aria-hidden="true" /> CSV Evaluasi
          </button>
          <button className="btn btn-secondary" disabled={periodRows.length === 0} onClick={() => doExport("pdf-ag")}>
            <FileText size={15} aria-hidden="true" /> PDF Evaluasi
          </button>
        </div>
      </div>
      {exportMsg && (
        <p className="form-alert" role="status" style={{ background: "var(--blue-soft)", borderColor: "var(--line-2)", color: "var(--blue-deep)" }}>
          {exportMsg}
        </p>
      )}

      {err && (
        <p className="form-alert" role="alert" style={{ marginBottom: "var(--s3)" }}>
          <CircleAlert size={17} aria-hidden="true" />
          {err}
        </p>
      )}
      {exportErr && (
        <p className="form-alert" role="alert" style={{ marginBottom: "var(--s3)" }}>
          <CircleAlert size={17} aria-hidden="true" />
          {exportErr}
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
              <th>Penanggung jawab</th>
              <th>Urgensi</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {busy && rows.length === 0 && (
              <tr>
                <td colSpan={8} className="table-empty">
                  Memuat daftar laporan…
                </td>
              </tr>
            )}
            {!busy && filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="table-empty">
                  <Inbox size={22} aria-hidden="true" style={{ margin: "0 auto 8px", color: "var(--line-2)" }} />
                  {rows.length === 0
                    ? "Belum ada laporan yang dapat kamu lihat."
                    : "Tidak ada laporan yang cocok dengan filter pada periode ini."}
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
                <td>{r.assignedToLabel ?? <span className="ink-3">Belum ditugaskan</span>}</td>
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
        Menampilkan {filtered.length} dari {periodRows.length} laporan pada periode ({periodLabel}). Penugasan kasus dilakukan dari halaman detail laporan.
      </p>
    </AdminShell>
  );
}
