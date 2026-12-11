// Agregasi statistik untuk halaman Statistik dan ekspor evaluasi.
// Semua dihitung di klien dari dokumen laporan yang sudah dimuat petugas berwenang.

import type { AdminReport } from "../services/firestore";
import { inPeriod, type PeriodRange } from "./period";

export interface CountItem {
  key: string;
  label: string;
  count: number;
}

export interface SeriesPoint {
  label: string;
  count: number;
}

export interface Summary {
  total: number;
  baru: number;
  p1Aktif: number;
  aktif: number;
  needInfo: number;
  selesai: number;
  resolvedPct: number;
  ongoing: number;
  avgResolveMs: number | null;
  byStatus: CountItem[];
  byPriority: CountItem[];
  byType: CountItem[];
  byLocation: CountItem[];
}

const ACTIVE = ["TRIAGE", "NEED_INFO", "VERIFICATION", "ACTION", "FOLLOW_UP"];
const DONE = ["RESOLVED", "CLOSED"];

export function countBy(rows: AdminReport[], keyFn: (r: AdminReport) => string[], labelFn: (key: string) => string): CountItem[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    for (const k of keyFn(r)) map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([key, count]) => ({ key, label: labelFn(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function summarize(rows: AdminReport[], labels: {
  status: Record<string, string>;
  priority: Record<string, string>;
  type: Record<string, string>;
  location: Record<string, string>;
}): Summary {
  const selesaiList = rows.filter((r) => DONE.includes(r.status) && r.createdAt && r.updatedAt);
  let avgResolveMs: number | null = null;
  if (selesaiList.length) {
    const totalMs = selesaiList.reduce(
      (acc, r) => acc + Math.max(0, new Date(r.updatedAt!).getTime() - new Date(r.createdAt!).getTime()),
      0
    );
    avgResolveMs = totalMs / selesaiList.length;
  }
  const selesai = rows.filter((r) => DONE.includes(r.status)).length;
  return {
    total: rows.length,
    baru: rows.filter((r) => r.status === "NEW").length,
    p1Aktif: rows.filter((r) => r.priority === "P1" && !DONE.includes(r.status)).length,
    aktif: rows.filter((r) => ACTIVE.includes(r.status)).length,
    needInfo: rows.filter((r) => r.status === "NEED_INFO").length,
    selesai,
    resolvedPct: rows.length ? Math.round((selesai / rows.length) * 1000) / 10 : 0,
    ongoing: rows.filter((r) => r.isOngoing).length,
    avgResolveMs,
    byStatus: countBy(rows, (r) => [r.status], (k) => labels.status[k] ?? k),
    byPriority: countBy(rows, (r) => [r.priority ?? "—"], (k) => (k === "—" ? "Belum dinilai" : `${k} · ${labels.priority[k] ?? k}`)),
    byType: countBy(rows, (r) => (r.bullyingTypes?.length ? r.bullyingTypes : ["—"]), (k) => (k === "—" ? "Tidak ada kategori" : labels.type[k] ?? k)),
    byLocation: countBy(rows, (r) => [r.location ?? "—"], (k) => (k === "—" ? "Tidak diisi" : labels.location[k] ?? k)),
  };
}

export function formatDuration(ms: number | null): string {
  if (ms == null) return "—";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} menit`;
  const hours = Math.round((minutes / 60) * 10) / 10;
  if (hours < 48) return `${hours} jam`;
  const days = Math.round((hours / 24) * 10) / 10;
  return `${days} hari`;
}

/** Seri waktu: per hari bila rentang ≤ 62 hari, selain itu per bulan. */
export function timeSeries(rows: AdminReport[], range: PeriodRange): { mode: "day" | "month"; points: SeriesPoint[] } {
  const dated = rows.filter((r) => r.createdAt);
  const start = range.start ?? (dated.length ? new Date(Math.min(...dated.map((r) => new Date(r.createdAt!).getTime()))) : new Date());
  const endExclusive = range.end ?? new Date(Date.now() + 86400000);
  const spanDays = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / 86400000));

  if (spanDays <= 62) {
    const days = Math.min(spanDays, 62);
    const points: SeriesPoint[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const count = dated.filter((r) => inPeriod(r.createdAt, { start: d, end: next, label: "" })).length;
      points.push({
        label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        count,
      });
    }
    return { mode: "day", points };
  }

  // Per bulan dari bulan awal rentang sampai bulan akhir (maks 24 titik terakhir)
  const points: SeriesPoint[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(endExclusive.getFullYear(), endExclusive.getMonth(), 1);
  let guard = 0;
  while (cursor <= last && guard++ < 36) {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    const count = dated.filter((r) => inPeriod(r.createdAt, { start: cursor, end: next, label: "" })).length;
    points.push({
      label: cursor.toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
      count,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return { mode: "month", points: points.slice(-24) };
}
