// Ekspor laporan: CSV (Excel) dan PDF via jendela cetak browser.
// Dua mode sesuai PRD §4.8:
// - Operasional: data kasus untuk petugas berwenang (peran tertentu, digerbang UI + dicatat audit).
// - Evaluasi: agregat anonim tanpa kronologi/identitas — aman untuk kepala sekolah.

import type { AdminReport } from "../services/firestore";
import { formatDate } from "../services/firestore";
import {
  BULLYING_TYPE_LABELS,
  LOCATION_LABELS,
  PRIORITY_LABELS,
  REPORT_TYPE_LABELS,
  STATUS_LABELS,
} from "./labels";
import { formatDuration, summarize } from "./stats";

const LABELS = {
  status: STATUS_LABELS,
  priority: PRIORITY_LABELS,
  type: BULLYING_TYPE_LABELS,
  location: LOCATION_LABELS,
};

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function download(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function esc(v: unknown): string {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  return `"${s.replace(/"/g, '""')}"`;
}

function escHtml(v: unknown): string {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function typeList(r: AdminReport): string {
  return (r.bullyingTypes ?? []).map((t) => BULLYING_TYPE_LABELS[t] ?? t).join(", ");
}

function locLabel(r: AdminReport): string {
  const base = r.location ? LOCATION_LABELS[r.location] ?? r.location : "—";
  return r.locationDetail ? `${base} — ${r.locationDetail}` : base;
}

// ---------- CSV operasional ----------
export function exportOperationalCsv(rows: AdminReport[], periodLabel: string): number {
  const header = [
    "Nomor Laporan",
    "Tanggal Masuk",
    "Jenis Pelapor",
    "Kategori",
    "Tanggal Kejadian",
    "Waktu Kejadian",
    "Lokasi",
    "Masih Berlangsung",
    "Prioritas",
    "Status",
    "Penanggung Jawab",
    "Identitas Sukarela",
    "Pihak Terkait",
    "Kronologi",
  ];
  const lines = [
    esc("SAHABAT YPM — Ekspor Operasional (rahasia, khusus petugas berwenang)"),
    esc(`Periode: ${periodLabel}`),
    esc(`Dibuat: ${formatDate(new Date().toISOString())}`),
    "",
    header.map(esc).join(","),
    ...rows.map((r) =>
      [
        r.reportNumber,
        formatDate(r.createdAt),
        REPORT_TYPE_LABELS[r.reportType ?? ""] ?? r.reportType ?? "—",
        typeList(r),
        r.incidentDate ?? "—",
        r.incidentTime ?? "—",
        locLabel(r),
        r.isOngoing ? "Ya" : "Tidak",
        r.priority ? `${r.priority} · ${PRIORITY_LABELS[r.priority] ?? r.priority}` : "—",
        STATUS_LABELS[r.status] ?? r.status,
        r.assignedToLabel ?? "Belum ditugaskan",
        r.identityProvided ? "Ya (tersimpan terpisah)" : "Tidak (anonim)",
        r.involved ?? "",
        r.description ?? "",
      ]
        .map(esc)
        .join(",")
    ),
  ];
  download(`sahabat-ypm-operasional-${stamp()}.csv`, "\uFEFF" + lines.join("\r\n"));
  return rows.length;
}

// ---------- CSV evaluasi agregat ----------
export function exportAggregateCsv(rows: AdminReport[], periodLabel: string): number {
  const s = summarize(rows, LABELS);
  const section = (title: string, items: Array<{ label: string; count: number }>) => [
    "",
    esc(title),
    [esc("Kategori"), esc("Jumlah")].join(","),
    ...items.map((i) => [esc(i.label), String(i.count)].join(",")),
  ];
  const lines = [
    esc("SAHABAT YPM — Laporan Evaluasi Agregat (anonim, tanpa kronologi/identitas)"),
    esc(`Periode: ${periodLabel}`),
    esc(`Dibuat: ${formatDate(new Date().toISOString())}`),
    "",
    esc("Ringkasan"),
    [esc("Metrik"), esc("Nilai")].join(","),
    [esc("Total laporan"), String(s.total)].join(","),
    [esc("Belum diperiksa (NEW)"), String(s.baru)].join(","),
    [esc("Prioritas P1 aktif"), String(s.p1Aktif)].join(","),
    [esc("Sedang ditangani"), String(s.aktif)].join(","),
    [esc("Menunggu informasi pelapor"), String(s.needInfo)].join(","),
    [esc("Selesai/ditutup"), String(s.selesai)].join(","),
    [esc("Persentase selesai (%)"), String(s.resolvedPct).replace(".", ",")].join(","),
    [esc("Masih berlangsung"), String(s.ongoing)].join(","),
    [esc("Rata-rata penyelesaian"), formatDuration(s.avgResolveMs)].join(","),
    ...section("Per status", s.byStatus),
    ...section("Per prioritas", s.byPriority),
    ...section("Per jenis kejadian", s.byType),
    ...section("Per lokasi", s.byLocation),
  ];
  download(`sahabat-ypm-evaluasi-${stamp()}.csv`, "\uFEFF" + lines.join("\r\n"));
  return rows.length;
}

// ---------- PDF via jendela cetak ----------
const PRINT_CSS = `
  *{box-sizing:border-box} body{font-family:system-ui,Segoe UI,Arial,sans-serif;color:#132a4a;margin:24px;font-size:12px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:14px;margin:22px 0 8px;color:#0a1f44}
  .meta{color:#42566f;margin-bottom:16px} table{border-collapse:collapse;width:100%}
  th,td{border:1px solid #bfd3ec;padding:6px 8px;text-align:left;vertical-align:top}
  th{background:#eff6fe} .head{display:flex;gap:14px;align-items:center;margin-bottom:14px}
  .head img{width:64px;height:64px;border-radius:14px;object-fit:cover}
  .case{border:1px solid #dce7f5;border-radius:8px;padding:10px 12px;margin:0 0 10px;break-inside:avoid}
  .case .no{font-weight:700} .case p{white-space:pre-wrap;margin:6px 0 0}
  .warn{background:#f7ecf0;border:1px solid #e3c6d0;color:#741f35;padding:8px 10px;border-radius:8px;margin-bottom:14px}
  @media print{body{margin:0}}
`;

function openPrint(html: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  w.focus();
  w.addEventListener("load", () => setTimeout(() => w.print(), 250));
  return true;
}

export function printOperationalPdf(rows: AdminReport[], periodLabel: string): boolean {
  const shown = rows.slice(0, 100);
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>SAHABAT YPM — Laporan Operasional</title><style>${PRINT_CSS}</style></head><body>
    <div class="head"><img src="/logo.jpg" alt=""><div><h1>SAHABAT YPM — Laporan Operasional</h1>
    <div class="meta">Periode: ${escHtml(periodLabel)} · Dibuat: ${escHtml(formatDate(new Date().toISOString()))} · ${rows.length} laporan${rows.length > shown.length ? ` (detail menampilkan ${shown.length} pertama)` : ""}</div></div></div>
    <p class="warn">Dokumen RAHASIA — hanya untuk petugas berwenang. Jangan sebarkan, gandakan, atau kirim melalui kanal tidak aman.</p>
    <h2>Ringkasan</h2>
    <table><thead><tr><th>Nomor</th><th>Masuk</th><th>Kategori</th><th>Lokasi</th><th>Prioritas</th><th>Status</th><th>Penanggung jawab</th></tr></thead><tbody>
    ${shown.map((r) => `<tr><td><b>${escHtml(r.reportNumber)}</b></td><td>${escHtml(formatDate(r.createdAt))}</td><td>${escHtml(typeList(r))}</td><td>${escHtml(locLabel(r))}</td><td>${escHtml(r.priority ?? "—")}</td><td>${escHtml(STATUS_LABELS[r.status] ?? r.status)}</td><td>${escHtml(r.assignedToLabel ?? "Belum ditugaskan")}</td></tr>`).join("")}
    </tbody></table>
    <h2>Kronologi per laporan</h2>
    ${shown.map((r) => `<div class="case"><span class="no">${escHtml(r.reportNumber)}</span> · ${escHtml(STATUS_LABELS[r.status] ?? r.status)} · ${escHtml(formatDurationMs(r))}<p>${escHtml(r.description ?? "")}</p></div>`).join("")}
  </body></html>`;
  return openPrint(html);
}

function formatDurationMs(r: AdminReport): string {
  return r.isOngoing ? "masih berlangsung" : "tidak dinyatakan masih berlangsung";
}

export function printAggregatePdf(rows: AdminReport[], periodLabel: string): boolean {
  const s = summarize(rows, LABELS);
  const table = (title: string, items: Array<{ label: string; count: number }>) => `
    <h2>${escHtml(title)}</h2>
    <table><thead><tr><th>Kategori</th><th>Jumlah</th></tr></thead><tbody>
    ${items.map((i) => `<tr><td>${escHtml(i.label)}</td><td>${i.count}</td></tr>`).join("") || `<tr><td colspan="2">Tidak ada data</td></tr>`}
    </tbody></table>`;
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>SAHABAT YPM — Laporan Evaluasi</title><style>${PRINT_CSS}</style></head><body>
    <div class="head"><img src="/logo.jpg" alt=""><div><h1>SAHABAT YPM — Laporan Evaluasi Agregat</h1>
    <div class="meta">Periode: ${escHtml(periodLabel)} · Dibuat: ${escHtml(formatDate(new Date().toISOString()))}</div></div></div>
    <p>Dokumen evaluasi agregat dan anonim — tidak memuat kronologi, identitas pelapor, atau bukti.</p>
    <h2>Ringkasan</h2>
    <table><tbody>
      <tr><th>Total laporan</th><td>${s.total}</td></tr>
      <tr><th>Belum diperiksa (NEW)</th><td>${s.baru}</td></tr>
      <tr><th>Prioritas P1 aktif</th><td>${s.p1Aktif}</td></tr>
      <tr><th>Sedang ditangani</th><td>${s.aktif}</td></tr>
      <tr><th>Menunggu informasi pelapor</th><td>${s.needInfo}</td></tr>
      <tr><th>Selesai/ditutup</th><td>${s.selesai} (${s.resolvedPct}%)</td></tr>
      <tr><th>Masih berlangsung</th><td>${s.ongoing}</td></tr>
      <tr><th>Rata-rata penyelesaian</th><td>${formatDuration(s.avgResolveMs)}</td></tr>
    </tbody></table>
    ${table("Per status", s.byStatus)}
    ${table("Per prioritas", s.byPriority)}
    ${table("Per jenis kejadian", s.byType)}
    ${table("Per lokasi", s.byLocation)}
  </body></html>`;
  return openPrint(html);
}
