import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, FileSpreadsheet, FileText, Info } from "lucide-react";
import { AdminShell } from "../components/Layout";
import { getAdminReports, logExport } from "../services/firestore";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from "../lib/labels";
import {
  filterByPeriod,
  periodRange,
  PERIOD_OPTIONS,
  todayInputValue,
  type PeriodFilter,
} from "../lib/period";
import { formatDuration, summarize, timeSeries, type CountItem } from "../lib/stats";
import {
  exportAggregateCsv,
  exportOperationalCsv,
  printAggregatePdf,
  printOperationalPdf,
} from "../lib/export";
import { CAN_EXPORT_OPERATIONAL, ROLE_LABELS, currentStaff, type Staff } from "../lib/staff";

type Row = Awaited<ReturnType<typeof getAdminReports>>[number];

const LABELS = {
  status: STATUS_LABELS,
  priority: PRIORITY_LABELS,
  type: BULLYING_TYPE_LABELS,
  location: LOCATION_LABELS,
};

export default function StatisticsPage() {
  const nav = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [exportErr, setExportErr] = useState("");
  const [exportMsg, setExportMsg] = useState("");
  const [period, setPeriod] = useState<PeriodFilter>({
    preset: "30d",
    from: todayInputValue(),
    to: todayInputValue(),
  });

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
      setRows(await getAdminReports(1000));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const range = useMemo(() => periodRange(period), [period]);
  const periodRows = useMemo(() => filterByPeriod(rows, period), [rows, period]);
  const summary = useMemo(() => summarize(periodRows, LABELS), [periodRows]);
  const series = useMemo(() => timeSeries(periodRows, range), [periodRows, range]);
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
        exportOperationalCsv(periodRows, range.label);
        await logExport("EXPORT_OPERATIONAL_CSV", { period: range.label, count: periodRows.length, source: "statistik" });
        setExportMsg(`Ekspor operasional CSV dibuat (${periodRows.length} laporan).`);
      } else if (kind === "csv-ag") {
        exportAggregateCsv(periodRows, range.label);
        await logExport("EXPORT_AGGREGATE_CSV", { period: range.label, count: periodRows.length, source: "statistik" });
        setExportMsg("Ekspor evaluasi agregat CSV dibuat.");
      } else if (kind === "pdf-op") {
        if (!printOperationalPdf(periodRows, range.label)) throw new Error("popup");
        await logExport("EXPORT_OPERATIONAL_PDF", { period: range.label, count: periodRows.length, source: "statistik" });
        setExportMsg("Jendela cetak operasional dibuka — simpan sebagai PDF dari dialog cetak browser.");
      } else {
        if (!printAggregatePdf(periodRows, range.label)) throw new Error("popup");
        await logExport("EXPORT_AGGREGATE_PDF", { period: range.label, count: periodRows.length, source: "statistik" });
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

  const seriesMax = Math.max(1, ...series.points.map((p) => p.count));

  return (
    <AdminShell email={staff?.email ?? ""} role={staff ? ROLE_LABELS[staff.role] : undefined}>
      <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
        <div className="row row-between" style={{ alignItems: "flex-end" }}>
          <div>
            <h1>Statistik laporan</h1>
            <p className="lede">
              Gambaran agregat untuk evaluasi sekolah — tanpa kronologi atau identitas pelapor.
              Periode aktif: <b style={{ color: "var(--ink)" }}>{range.label}</b>.
            </p>
          </div>
          <button className="btn btn-secondary" onClick={load} disabled={busy}>
            {busy ? "Memuat…" : "Muat ulang"}
          </button>
        </div>
      </div>

      <div className="filters" aria-label="Filter periode statistik">
        <label className="visually-hidden" htmlFor="s-period">
          Periode statistik
        </label>
        <select
          id="s-period"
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
            <label className="visually-hidden" htmlFor="s-from">
              Dari tanggal
            </label>
            <input
              id="s-from"
              className="input"
              type="date"
              value={period.from}
              onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
            />
            <label className="visually-hidden" htmlFor="s-to">
              Sampai tanggal
            </label>
            <input
              id="s-to"
              className="input"
              type="date"
              value={period.to}
              onChange={(e) => setPeriod((p) => ({ ...p, to: e.target.value }))}
            />
          </>
        )}
        <div className="row" style={{ gap: 8, flex: "0 0 auto" }}>
          <button className="btn btn-secondary" disabled={!canExportOperational || periodRows.length === 0} onClick={() => doExport("csv-op")} title={canExportOperational ? undefined : "Peranmu tidak memiliki izin ekspor operasional"}>
            <FileSpreadsheet size={15} aria-hidden="true" /> CSV Operasional
          </button>
          <button className="btn btn-secondary" disabled={!canExportOperational || periodRows.length === 0} onClick={() => doExport("pdf-op")} title={canExportOperational ? undefined : "Peranmu tidak memiliki izin ekspor operasional"}>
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
        <p className="form-alert" role="alert">
          <CircleAlert size={17} aria-hidden="true" /> {err}
        </p>
      )}
      {exportErr && (
        <p className="form-alert" role="alert">
          <CircleAlert size={17} aria-hidden="true" /> {exportErr}
        </p>
      )}

      <div className="stat-strip mt-s4" aria-label="Indikator utama">
        <div className="stat">
          <b>{summary.total}</b>
          <span>Total laporan pada periode</span>
        </div>
        <div className="stat">
          <b>{summary.resolvedPct}%</b>
          <span>Selesai/ditutup dari total</span>
        </div>
        <div className="stat">
          <b className={summary.p1Aktif > 0 ? "attention" : ""}>{summary.p1Aktif}</b>
          <span>P1 darurat yang belum selesai</span>
        </div>
        <div className="stat">
          <b>{summary.needInfo}</b>
          <span>Menunggu informasi pelapor</span>
        </div>
        <div className="stat">
          <b>{summary.ongoing}</b>
          <span>Dinyatakan masih berlangsung</span>
        </div>
        <div className="stat">
          <b>{formatDuration(summary.avgResolveMs)}</b>
          <span>Rata-rata penyelesaian kasus selesai</span>
        </div>
      </div>

      {busy && rows.length === 0 ? (
        <p className="ink-3 small mt-s5">Memuat data statistik…</p>
      ) : periodRows.length === 0 ? (
        <div className="panel chart-panel mt-s4">
          <p className="ink-2 small">
            Tidak ada laporan pada periode ini. Coba perluas periode di atas — atau memang belum ada laporan masuk.
          </p>
        </div>
      ) : (
        <div className="stats-grid">
          <section className="panel chart-panel wide" aria-labelledby="tren-judul">
            <h2 id="tren-judul">
              Tren laporan masuk {series.mode === "day" ? "(per hari)" : "(per bulan)"}
            </h2>
            <div className="vchart" role="img" aria-label={`Grafik batang tren laporan. Total ${summary.total} laporan pada periode.`}>
              {series.points.map((p, i) => (
                <div className="col" key={`${p.label}-${i}`} title={`${p.label}: ${p.count} laporan`}>
                  <div className="bar" style={{ height: `${Math.max(2, Math.round((p.count / seriesMax) * 100))}%` }} />
                </div>
              ))}
            </div>
            <div className="vchart-labels" aria-hidden="true">
              {series.points.map((p, i) => (
                <span key={`${p.label}-${i}`}>{p.label}</span>
              ))}
            </div>
          </section>

          <BreakdownPanel title="Per status penanganan" items={summary.byStatus} />
          <BreakdownPanel title="Per tingkat urgensi" items={summary.byPriority} dangerKeys={["P1 · Darurat"]} />
          <BreakdownPanel title="Per jenis kejadian" items={summary.byType} />
          <BreakdownPanel title="Per lokasi kejadian" items={summary.byLocation} />
        </div>
      )}

      <div className="soon mt-s5">
        <Info size={18} aria-hidden="true" />
        <span>
          <b style={{ color: "var(--ink)" }}>Cara membaca angka ini:</b> “Rata-rata penyelesaian” dihitung
          dari waktu laporan masuk sampai pembaruan status terakhir pada kasus yang sudah selesai/ditutup —
          bukan janji batas waktu. “Laporan berulang” tidak dapat diidentifikasi dari data ini karena pelapor
          anonim tidak memiliki identitas yang dapat dicocokkan. Data dihitung dari maks. 1.000 laporan terbaru.
        </span>
      </div>
    </AdminShell>
  );
}

function BreakdownPanel({
  title,
  items,
  dangerKeys = [],
}: {
  title: string;
  items: CountItem[];
  dangerKeys?: string[];
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <section className="panel chart-panel" aria-label={title}>
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className="micro ink-3">Tidak ada data.</p>
      ) : (
        <div className="hbars">
          {items.map((i) => (
            <div className="hbar" key={i.key}>
              <span className="lbl" title={i.label}>
                {i.label}
              </span>
              <span className="track" role="img" aria-label={`${i.label}: ${i.count}`}>
                <span
                  className={`fill${dangerKeys.includes(i.label) ? " danger" : ""}`}
                  style={{ width: `${Math.max(2, Math.round((i.count / max) * 100))}%`, display: "block" }}
                />
              </span>
              <span className="val">{i.count}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
