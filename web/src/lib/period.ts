// Filter periode bersama untuk dashboard, statistik, dan ekspor.

export type PeriodPreset = "all" | "today" | "7d" | "30d" | "month" | "custom";

export interface PeriodFilter {
  preset: PeriodPreset;
  from: string; // yyyy-mm-dd (preset custom)
  to: string; // yyyy-mm-dd (preset custom)
}

export const PERIOD_OPTIONS: Array<{ id: PeriodPreset; label: string }> = [
  { id: "all", label: "Semua periode" },
  { id: "today", label: "Hari ini" },
  { id: "7d", label: "7 hari terakhir" },
  { id: "30d", label: "30 hari terakhir" },
  { id: "month", label: "Bulan ini" },
  { id: "custom", label: "Periode kustom…" },
];

export function todayInputValue(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export interface PeriodRange {
  start: Date | null;
  end: Date | null; // eksklusif
  label: string;
}

export function periodRange(p: PeriodFilter, now = new Date()): PeriodRange {
  const today = startOfDay(now);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const fmt = (d: Date) =>
    d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  switch (p.preset) {
    case "all":
      return { start: null, end: null, label: "Semua periode" };
    case "today":
      return { start: today, end: tomorrow, label: `Hari ini (${fmt(today)})` };
    case "7d": {
      const s = new Date(today);
      s.setDate(s.getDate() - 6);
      return { start: s, end: tomorrow, label: `7 hari terakhir (${fmt(s)} – ${fmt(today)})` };
    }
    case "30d": {
      const s = new Date(today);
      s.setDate(s.getDate() - 29);
      return { start: s, end: tomorrow, label: `30 hari terakhir (${fmt(s)} – ${fmt(today)})` };
    }
    case "month": {
      const s = new Date(today.getFullYear(), today.getMonth(), 1);
      return { start: s, end: tomorrow, label: `Bulan ini (${fmt(s)} – ${fmt(today)})` };
    }
    case "custom": {
      const start = p.from ? startOfDay(new Date(`${p.from}T00:00:00`)) : null;
      let end: Date | null = null;
      if (p.to) {
        end = startOfDay(new Date(`${p.to}T00:00:00`));
        end.setDate(end.getDate() + 1);
      }
      const label =
        start && end
          ? `${fmt(start)} – ${fmt(new Date(end.getTime() - 86400000))}`
          : start
            ? `Mulai ${fmt(start)}`
            : end
              ? `Sampai ${fmt(new Date(end.getTime() - 86400000))}`
              : "Periode kustom";
      return { start, end, label };
    }
  }
}

export function inPeriod(iso: string | null | undefined, range: PeriodRange): boolean {
  if (!range.start && !range.end) return true;
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (range.start && t < range.start.getTime()) return false;
  if (range.end && t >= range.end.getTime()) return false;
  return true;
}

export function filterByPeriod<T extends { createdAt: string | null }>(rows: T[], p: PeriodFilter): T[] {
  const range = periodRange(p);
  return rows.filter((r) => inPeriod(r.createdAt, range));
}
