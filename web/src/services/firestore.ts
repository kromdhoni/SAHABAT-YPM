import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp,
  DocumentData,
  updateDoc,
  runTransaction,
  arrayUnion,
} from "firebase/firestore";
import { db } from "../firebase";

export interface ReportInput {
  reportType: string;
  types: string[];
  date: string | null;
  time: string | null;
  location: string;
  locationDetail: string;
  description: string;
  ongoing: string;
  involved: string;
  involvedUnknown: boolean;
  identity: "ANON" | "VOLUNTARY";
  name: string;
  className: string;
  contact: string;
}

export interface CreatedReport {
  reportNumber: string;
  accessToken: string;
  id: string;
}

const REPORTS = "reports";
const REPORT_ACCESS = "report_access";
const REPORT_PRIVATE = "report_private";
const AUDIT_LOGS = "audit_logs";

const STATUS_LABELS: Record<string, string> = {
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

// ---------- Public: create report ----------
export async function createReport(input: ReportInput): Promise<CreatedReport> {
  const accessToken = crypto.randomUUID().replace(/-/g, "").slice(0, 24).toUpperCase();
  const year = new Date().getFullYear();
  const random = crypto.getRandomValues(new Uint8Array(5));
  const reportNumber = `SYP-${year}-${Array.from(random, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

  const batch = writeBatch(db);
  const reportRef = doc(collection(db, REPORTS));
  // report_access document ID = reportNumber, agar dapat diakses publik untuk pelacakan.
  const accessRef = doc(db, REPORT_ACCESS, reportNumber);

  batch.set(reportRef, {
    reportNumber,
    reportType: input.reportType,
    bullyingTypes: input.types,
    incidentDate: input.date || null,
    incidentTime: input.time || null,
    location: input.location,
    locationDetail: input.locationDetail,
    description: input.description,
    isOngoing: input.ongoing === "YES",
    involved: input.involvedUnknown ? "" : input.involved,
    identityProvided: input.identity === "VOLUNTARY",
    priority: input.ongoing === "YES" ? "P2" : "P3",
    status: "NEW",
    publicMessage: "Laporan telah diterima. Petugas akan melakukan pemeriksaan awal.",
    assignedTo: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    schemaVersion: 1,
  });

  batch.set(accessRef, {
    reportNumber,
    reportId: reportRef.id,
    accessToken,
    status: "NEW",
    publicMessage: "Laporan telah diterima. Petugas akan melakukan pemeriksaan awal.",
    failedAttempts: 0,
    revoked: false,
    createdAt: serverTimestamp(),
  });

  if (input.identity === "VOLUNTARY") {
    batch.set(doc(collection(db, REPORT_PRIVATE), reportRef.id), {
      reporterName: input.name,
      studentClass: input.className || null,
      contact: input.contact || null,
      consentRecordedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(collection(db, AUDIT_LOGS)), {
    actorType: "SYSTEM",
    action: "REPORT_CREATED",
    reportId: reportRef.id,
    reportNumber,
    createdAt: serverTimestamp(),
  });

  await batch.commit();

  return { reportNumber, accessToken, id: reportRef.id };
}

// ---------- Public: track report ----------
export interface TrackResult {
  id: string;
  reportNumber: string;
  status: string;
  statusLabel: string;
  publicMessage: string;
  priority?: string | null;
  isOngoing?: boolean | null;
  createdAt: string | null;
  updatedAt: string | null;
  messages: Array<{ message: string; senderType: string; createdAt: string | null }>;
}

export async function trackReport(reportNumber: string, accessToken: string): Promise<TrackResult | null> {
  // 1. Baca report_access/{reportNumber} (publik, ID = reportNumber)
  const accessSnap = await getDoc(doc(db, REPORT_ACCESS, reportNumber));
  if (!accessSnap.exists()) return null;

  const access = accessSnap.data() as DocumentData;
  if (access.revoked === true || access.accessToken !== accessToken) return null;

  const reportId = access.reportId;

  // 2. Baca report detail (staff-only collection, tapi kita hanya butuh field yang sudah ada di access)
  // Reports collection read-terbatas staff; pakai data dari access untuk tampilan publik.
  const reportSnap = await getDoc(doc(db, REPORTS, reportId));
  const report = reportSnap.exists() ? (reportSnap.data() as DocumentData) : {};

  // 3. Ambil pesan dari subcollection report_access/{reportNumber}/messages
  const msgRef = collection(db, REPORT_ACCESS, reportNumber, "messages");
  const msgQ = query(msgRef, orderBy("createdAt", "asc"), limit(50));
  const msgSnap = await getDocs(msgQ);

  const messages = msgSnap.docs.map((d) => {
    const m = d.data() as DocumentData;
    return {
      message: m.message,
      senderType: m.senderType,
      createdAt: m.createdAt?.toDate?.().toISOString() || null,
    };
  });

  return {
    id: reportId,
    reportNumber: access.reportNumber,
    status: access.status ?? report.status ?? "NEW",
    statusLabel: STATUS_LABELS[access.status ?? report.status ?? "NEW"] ?? "Sedang diproses",
    publicMessage: access.publicMessage ?? report.publicMessage ?? "Laporanmu sedang ditangani petugas.",
    priority: report.priority ?? null,
    isOngoing: report.isOngoing ?? null,
    createdAt: access.createdAt?.toDate?.().toISOString() || null,
    updatedAt: report.updatedAt?.toDate?.().toISOString() || null,
    messages,
  };
}

// ---------- Public: send message from reporter ----------
export async function sendReportMessage(reportNumber: string, accessToken: string, message: string): Promise<boolean> {
  const accessRef = doc(db, REPORT_ACCESS, reportNumber);
  const accessSnap = await getDoc(accessRef);
  const access = accessSnap.data() as DocumentData | undefined;
  if (!access || access.revoked === true || access.accessToken !== accessToken) return false;

  await addDoc(collection(db, REPORT_ACCESS, reportNumber, "messages"), {
    reportNumber,
    senderType: "REPORTER",
    message,
    visibility: "STAFF_ONLY",
    createdAt: serverTimestamp(),
  });

  await addDoc(collection(db, AUDIT_LOGS), {
    actorType: "REPORTER_TOKEN",
    action: "REPORTER_MESSAGE",
    reportNumber,
    createdAt: serverTimestamp(),
  });

  return true;
}

// ---------- Admin: list reports ----------
export interface AdminReport {
  id: string;
  reportNumber: string;
  reportType?: string | null;
  bullyingTypes?: string[];
  incidentDate?: string | null;
  incidentTime?: string | null;
  location?: string | null;
  locationDetail?: string | null;
  description?: string;
  isOngoing?: boolean;
  involved?: string | null;
  priority?: string | null;
  status: string;
  publicMessage?: string | null;
  identityProvided?: boolean;
  assignedTo?: string | null;
  assignedToLabel?: string | null;
  assignedAt?: string | null;
  assignedByLabel?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export async function getAdminReports(limitCount = 500): Promise<AdminReport[]> {
  const snap = await getDocs(query(collection(db, REPORTS), orderBy("createdAt", "desc"), limit(limitCount)));
  return snap.docs.map((doc) => {
    const d = doc.data() as DocumentData;
    return {
      id: doc.id,
      reportNumber: d.reportNumber,
      reportType: d.reportType ?? null,
      bullyingTypes: d.bullyingTypes ?? [],
      incidentDate: d.incidentDate ?? null,
      incidentTime: d.incidentTime ?? null,
      location: d.location ?? null,
      locationDetail: d.locationDetail ?? null,
      description: d.description ?? "",
      isOngoing: d.isOngoing ?? false,
      involved: d.involved ?? null,
      priority: d.priority ?? null,
      status: d.status,
      publicMessage: d.publicMessage ?? null,
      identityProvided: d.identityProvided ?? false,
      assignedTo: d.assignedTo ?? null,
      assignedToLabel: d.assignedToLabel ?? null,
      assignedAt: d.assignedAt?.toDate?.().toISOString() || null,
      assignedByLabel: d.assignedByLabel ?? null,
      createdAt: d.createdAt?.toDate?.().toISOString() || null,
      updatedAt: d.updatedAt?.toDate?.().toISOString() || null,
    };
  });
}

// ---------- Admin: detail report ----------
export interface AdminReportDetail extends AdminReport {
  messages: Array<{
    message: string;
    senderType: string;
    visibility: string;
    createdAt: string | null;
  }>;
  notes: Array<{
    description: string;
    createdByLabel?: string | null;
    createdAt: string | null;
  }>;
}

export async function getAdminReportDetail(reportId: string): Promise<AdminReportDetail | null> {
  const reportSnap = await getDoc(doc(db, REPORTS, reportId));
  if (!reportSnap.exists()) return null;
  const r = reportSnap.data() as DocumentData;

  const accessNumber = r.reportNumber;
  const msgSnap = await getDocs(
    query(collection(db, REPORT_ACCESS, accessNumber, "messages"), orderBy("createdAt", "asc"))
  );
  const messages = msgSnap.docs.map((d) => {
    const m = d.data() as DocumentData;
    return {
      message: m.message,
      senderType: m.senderType,
      visibility: m.visibility,
      createdAt: m.createdAt?.toDate?.().toISOString() || null,
    };
  });

  const noteSnap = await getDocs(
    query(collection(db, "case_notes"), where("reportId", "==", reportId), orderBy("createdAt", "asc"))
  );
  const notes = noteSnap.docs.map((d) => {
    const m = d.data() as DocumentData;
    return {
      description: m.description,
      createdByLabel: m.createdByLabel ?? null,
      createdAt: m.createdAt?.toDate?.().toISOString() || null,
    };
  });

  return {
    id: reportSnap.id,
    reportNumber: r.reportNumber,
    reportType: r.reportType ?? null,
    bullyingTypes: r.bullyingTypes ?? [],
    incidentDate: r.incidentDate ?? null,
    incidentTime: r.incidentTime ?? null,
    location: r.location ?? null,
    locationDetail: r.locationDetail ?? null,
    description: r.description ?? "",
    isOngoing: r.isOngoing ?? false,
    involved: r.involved ?? null,
    priority: r.priority ?? null,
    status: r.status,
    publicMessage: r.publicMessage ?? null,
    identityProvided: r.identityProvided ?? false,
    assignedTo: r.assignedTo ?? null,
    assignedToLabel: r.assignedToLabel ?? null,
    assignedAt: r.assignedAt?.toDate?.().toISOString() || null,
    assignedByLabel: r.assignedByLabel ?? null,
    createdAt: r.createdAt?.toDate?.().toISOString() || null,
    updatedAt: r.updatedAt?.toDate?.().toISOString() || null,
    messages,
    notes,
  };
}

// ---------- Admin: update status ----------
export async function updateReportStatus(
  reportId: string,
  status: string,
  publicMessage: string | null
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, REPORTS, reportId);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error("Laporan tidak ditemukan.");
    const d = snap.data() as DocumentData;
    tx.update(ref, { status, updatedAt: serverTimestamp(), publicMessage });
    // Update report_access too (public copy)
    const accessRef = doc(db, REPORT_ACCESS, d.reportNumber);
    tx.update(accessRef, { status, publicMessage });
    tx.set(doc(collection(db, AUDIT_LOGS)), {
      actorType: "STAFF",
      action: "STATUS_CHANGED",
      reportId,
      reportNumber: d.reportNumber,
      newStatus: status,
      createdAt: serverTimestamp(),
    });
  });
}

// ---------- Admin: send message ----------
export async function sendAdminMessage(
  reportId: string,
  message: string,
  visibility: "REPORTER_VISIBLE" | "INTERNAL_ONLY"
): Promise<void> {
  const reportSnap = await getDoc(doc(db, REPORTS, reportId));
  if (!reportSnap.exists) throw new Error("Laporan tidak ditemukan.");
  const r = reportSnap.data() as DocumentData;
  const reportNumber = r.reportNumber;

  await addDoc(collection(db, REPORT_ACCESS, reportNumber, "messages"), {
    reportNumber,
    senderType: "STAFF",
    message,
    visibility,
    createdAt: serverTimestamp(),
  });
  await addDoc(collection(db, AUDIT_LOGS), {
    actorType: "STAFF",
    action: "MESSAGE_SENT",
    reportId,
    reportNumber,
    createdAt: serverTimestamp(),
  });
}

// ---------- Admin: view private identity ----------
export interface PrivateIdentity {
  reporterName?: string;
  studentClass?: string | null;
  contact?: string | null;
  consentRecordedAt?: string | null;
}

export async function getPrivateIdentity(reportId: string): Promise<PrivateIdentity | null> {
  const snap = await getDoc(doc(db, REPORT_PRIVATE, reportId));
  if (!snap.exists()) return null;
  const d = snap.data() as DocumentData;
  return {
    reporterName: d.reporterName ?? undefined,
    studentClass: d.studentClass ?? null,
    contact: d.contact ?? null,
    consentRecordedAt: d.consentRecordedAt?.toDate?.().toISOString() || null,
  };
}

// ---------- Admin: add note ----------
export async function addCaseNote(reportId: string, description: string, createdByLabel?: string): Promise<void> {
  await addDoc(collection(db, "case_notes"), {
    reportId,
    description,
    createdByLabel,
    createdAt: serverTimestamp(),
  });
  await addDoc(collection(db, AUDIT_LOGS), {
    actorType: "STAFF",
    action: "NOTE_ADDED",
    reportId,
    createdAt: serverTimestamp(),
  });
}

// ---------- Admin: direktori petugas (penugasan) ----------
export interface StaffUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  active: boolean;
}

export async function getStaffUsers(): Promise<StaffUser[]> {
  const snap = await getDocs(collection(db, "users"));
  const users = snap.docs
    .map((d) => {
      const m = d.data() as DocumentData;
      return {
        uid: d.id,
        email: String(m.email ?? ""),
        displayName: String(m.displayName ?? m.email ?? d.id),
        role: String(m.role ?? ""),
        active: m.active !== false,
      };
    })
    .filter((u) => u.active && u.email);
  users.sort((a, b) => a.displayName.localeCompare(b.displayName, "id"));
  return users;
}

// ---------- Admin: penugasan kasus ----------
export async function assignReport(
  reportId: string,
  assigneeUid: string | null,
  assigneeLabel: string | null,
  assignerLabel: string
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, REPORTS, reportId);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error("Laporan tidak ditemukan.");
    const d = snap.data() as DocumentData;
    tx.update(ref, {
      assignedTo: assigneeUid,
      assignedToLabel: assigneeLabel,
      assignedAt: assigneeUid ? serverTimestamp() : null,
      assignedByLabel: assignerLabel,
      updatedAt: serverTimestamp(),
    });
    tx.set(doc(collection(db, AUDIT_LOGS)), {
      actorType: "STAFF",
      action: assigneeUid ? "CASE_ASSIGNED" : "CASE_UNASSIGNED",
      reportId,
      reportNumber: d.reportNumber,
      assignedTo: assigneeUid,
      assignedToLabel: assigneeLabel,
      createdAt: serverTimestamp(),
    });
  });
}

// ---------- Admin: audit ekspor ----------
export async function logExport(action: string, meta: Record<string, unknown>): Promise<void> {
  try {
    await addDoc(collection(db, AUDIT_LOGS), {
      actorType: "STAFF",
      action,
      ...meta,
      createdAt: serverTimestamp(),
    });
  } catch {
    /* audit ekspor tidak boleh menggagalkan unduhan */
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function statusLabel(s: string): string {
  return STATUS_LABELS[s] ?? "Sedang diproses";
}
