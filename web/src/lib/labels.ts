// Terjemahan label status, kategori, dan pilihan mengikuti PRD §3.3–§3.4.

export const STATUS_LABELS: Record<string, string> = {
  NEW: "Laporan diterima",
  TRIAGE: "Sedang diperiksa",
  NEED_INFO: "Membutuhkan informasi tambahan",
  VERIFICATION: "Sedang diverifikasi",
  ACTION: "Sedang ditangani",
  FOLLOW_UP: "Dalam tindak lanjut",
  RESOLVED: "Penanganan selesai",
  CLOSED: "Laporan ditutup",
  REFERRED: "Dikoordinasikan dengan pihak terkait",
};

// Urutan status untuk garis waktu pelacakan siswa (PRD §3.3).
export const STATUS_FLOW = ["NEW", "TRIAGE", "NEED_INFO", "VERIFICATION", "ACTION", "FOLLOW_UP", "RESOLVED", "CLOSED"] as const;

export const REPORT_TYPE_LABELS: Record<string, string> = {
  VICTIM: "Saya mengalami",
  WITNESS: "Saya melihat",
  INFORMATION: "Saya mengetahui",
};

export const BULLYING_TYPE_LABELS: Record<string, string> = {
  VERBAL: "Verbal",
  PHYSICAL: "Fisik",
  SOCIAL: "Sosial",
  CYBER: "Cyberbullying",
  THREAT: "Ancaman",
  EXTORTION: "Pemerasan",
  OTHER: "Lainnya",
};

export const BULLYING_TYPE_HELP: Record<string, string> = {
  VERBAL: "Ejekan, hinaan, komentar merendahkan, atau ancaman lisan.",
  PHYSICAL: "Dorongan, pukulan, atau perlakuan kasar yang menyakiti tubuh.",
  SOCIAL: "Dikucilkan, diasingkan, atau disebarkan rumor tentangmu.",
  CYBER: "Ejekan, ancaman, atau penyebaran konten lewat media sosial dan pesan.",
  THREAT: "Intimidasi atau kata-kata yang membuatmu takut atas keselamatanmu.",
  EXTORTION: "Permintaan uang atau barang dengan paksaan, atau perusakan barang.",
  OTHER: "Perilaku menyakiti lain yang tidak masuk daftar di atas.",
};

export const LOCATION_LABELS: Record<string, string> = {
  CLASSROOM: "Ruang kelas",
  TOILET: "Toilet",
  CANTEEN: "Kantin",
  FIELD: "Lapangan",
  CORRIDOR: "Koridor",
  OUTSIDE: "Luar sekolah",
  ONLINE: "Media sosial / digital",
  OTHER: "Tempat lain",
};

export const PRIORITY_LABELS: Record<string, string> = {
  P1: "Darurat",
  P2: "Tinggi",
  P3: "Sedang",
  P4: "Informasi",
};

export function statusLabel(s: string): string {
  return STATUS_LABELS[s] ?? "Sedang diproses";
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
