import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

initializeApp();
const db = getFirestore();
const pepper = defineSecret("REPORT_CODE_PEPPER");
const waUrl = defineSecret("WHATSAPP_API_URL");
const waToken = defineSecret("WHATSAPP_API_TOKEN");
const waSender = defineSecret("WHATSAPP_SENDER_ID");
const waRecipients = defineSecret("WHATSAPP_RECIPIENTS");

const app = express();
app.disable("x-powered-by");
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map(x=>x.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  credentials: false
}));
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, max-age=0");
  res.set("Pragma", "no-cache");
  res.set("Referrer-Policy", "no-referrer");
  next();
});

const fail = (res: Response, status: number, message: string) => res.status(status).json({ error: message });
const clean = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
const validTypes = new Set(["VERBAL","PHYSICAL","SOCIAL","CYBER","THREAT","EXTORTION","OTHER"]);
const statusLabels: Record<string,string> = {
  NEW:"Laporan diterima", TRIAGE:"Sedang diperiksa", NEED_INFO:"Membutuhkan informasi tambahan",
  VERIFICATION:"Sedang diverifikasi", ACTION:"Sedang ditangani", FOLLOW_UP:"Dalam tindak lanjut",
  RESOLVED:"Penanganan selesai", CLOSED:"Laporan ditutup", REFERRED:"Dikoordinasikan dengan pihak terkait"
};
function codeHash(code: string) {
  return createHmac("sha256", pepper.value()).update(code).digest("hex");
}
function constantTimeEqual(a: string, b: string) {
  const aa = Buffer.from(a, "hex"), bb = Buffer.from(b, "hex");
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
function makeAccessCode() {
  return randomBytes(20).toString("base64url").toUpperCase();
}
function makeReportNumber() {
  const year = new Date().getFullYear();
  const random = randomBytes(5).toString("hex").toUpperCase();
  return `SYP-${year}-${random}`;
}
function getBearer(req: Request) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}
type Staff = { uid: string; role: string };
const roles = new Set(["SUPER_ADMIN","HEADMASTER","COORDINATOR","OFFICER","COUNSELOR","AUDITOR"]);
async function staffAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = getBearer(req);
    if (!token) return fail(res, 401, "Autentikasi diperlukan.");
    const decoded = await getAuth().verifyIdToken(token, true);
    const role = String(decoded.role || "");
    if (decoded.active !== true || !roles.has(role)) return fail(res, 403, "Akses tidak diizinkan.");
    (req as any).staff = { uid: decoded.uid, role } as Staff;
    next();
  } catch { return fail(res, 401, "Sesi tidak valid."); }
}
function requireRole(...allowed: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const staff = (req as any).staff as Staff;
    if (!staff || !allowed.includes(staff.role)) return fail(res, 403, "Akses tidak diizinkan.");
    next();
  };
}
// Fingerprint hanya untuk rate-limit sementara. IP mentah tidak ditulis ke database.
// Konfigurasi logging pada Firebase/Cloud Load Balancer tetap harus ditinjau.
async function rateLimit(req: Request, bucket: string, limit: number, windowMs: number) {
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "unknown").split(",")[0].trim();
  const fingerprint = createHmac("sha256", pepper.value()).update(ip).digest("hex").slice(0,32);
  const window = Math.floor(Date.now()/windowMs);
  const ref = db.collection("rate_limits").doc(`${bucket}_${fingerprint}_${window}`);
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const count = Number(snap.data()?.count || 0);
    if (count >= limit) return false;
    tx.set(ref, { count: count+1, expiresAt: Timestamp.fromMillis((window+2)*windowMs) });
    return true;
  });
}
async function verifyAppCheck(req: Request) {
  const token = String(req.headers["x-firebase-appcheck"] || "");
  if (!token) return false;
  try {
    const { getAppCheck } = await import("firebase-admin/app-check");
    await getAppCheck().verifyToken(token);
    return true;
  } catch { return false; }
}
async function notifyWhatsApp(reportNumber: string, priority: string) {
  // Adapter generik. Sesuaikan URL dan payload sesuai dokumentasi provider resmi.
  // Tidak pernah kirim identitas, kronologi, bukti, atau kode akses.
  const url = waUrl.value(), token = waToken.value(), sender = waSender.value();
  const recipients = waRecipients.value().split(",").map(x=>x.trim()).filter(Boolean);
  if (!url || !token || !sender || !recipients.length) return;
  for (const recipient of recipients) {
    try {
      await fetch(url, {
        method:"POST",
        headers:{"Authorization":`Bearer ${token}`,"Content-Type":"application/json"},
        body:JSON.stringify({sender, recipient, message:`SAHABAT YPM: laporan baru ${reportNumber}. Prioritas: ${priority}. Silakan buka dashboard petugas.`}),
        signal:AbortSignal.timeout(5000)
      });
    } catch (e) { console.error("WA notification failed", e instanceof Error ? e.name : "unknown"); }
  }
}
function publicReportData(d: FirebaseFirestore.DocumentData) {
  return { reportNumber:d.reportNumber, status:d.status, statusLabel:statusLabels[d.status] || "Sedang diproses",
    publicMessage:d.publicMessage || "Laporanmu sedang ditangani petugas." };
}
app.get("/health", (_req,res)=>res.json({ok:true,service:"sahabat-ypm-api"}));

app.post("/public/reports", async (req,res) => {
  try {
    if (!(await verifyAppCheck(req))) return fail(res, 403, "Verifikasi keamanan gagal. Muat ulang halaman.");
    if (!(await rateLimit(req,"create",4,60*60*1000))) return fail(res,429,"Terlalu banyak percobaan. Silakan coba lagi nanti.");
    const b = req.body || {};
    const reportType = clean(b.reportType,20);
    const types = Array.isArray(b.types) ? b.types.filter((x:unknown)=>typeof x==="string" && validTypes.has(x)).slice(0,7) : [];
    const description = clean(b.description,4000);
    if (!["VICTIM","WITNESS","INFORMATION"].includes(reportType) || !types.length || description.length < 15)
      return fail(res,400,"Lengkapi jenis laporan, kategori kejadian, dan kronologi minimal 15 karakter.");
    const date = clean(b.date,10);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res,400,"Format tanggal tidak valid.");
    const identity = b.identity === true;
    if (identity && !clean(b.name,100)) return fail(res,400,"Nama diperlukan jika memilih memberikan identitas.");
    const reportNumber = makeReportNumber(), accessCode = makeAccessCode();
    const reportRef = db.collection("reports").doc();
    const priority = b.ongoing === "YES" ? "P2" : "P3";
    const batch = db.batch();
    batch.create(reportRef, {
      reportNumber, reportType, bullyingTypes:types, incidentDate:date || null,
      incidentTime:clean(b.time,5) || null, location:clean(b.location,30),
      locationDetail:clean(b.detail,160), description, isOngoing:b.ongoing === "YES",
      priority, status:"NEW", publicMessage:"Laporan telah diterima. Petugas akan melakukan pemeriksaan awal.",
      assignedTo:null, identityProvided:identity, createdAt:FieldValue.serverTimestamp(),
      updatedAt:FieldValue.serverTimestamp(), schemaVersion:1
    });
    batch.create(db.collection("report_access").doc(reportRef.id), {
      accessCodeHash:codeHash(accessCode), failedAttempts:0, revoked:false,
      createdAt:FieldValue.serverTimestamp()
    });
    if (identity) {
      batch.create(db.collection("report_private").doc(reportRef.id), {
        reporterName:clean(b.name,100), studentClass:clean(b.className,40) || null,
        contact:clean(b.contact,100) || null, consentRecordedAt:FieldValue.serverTimestamp(),
        createdAt:FieldValue.serverTimestamp()
      });
    }
    batch.create(db.collection("audit_logs").doc(), {
      actorType:"SYSTEM", action:"REPORT_CREATED", reportId:reportRef.id,
      createdAt:FieldValue.serverTimestamp()
    });
    await batch.commit();
    await notifyWhatsApp(reportNumber,priority);
    return res.status(201).json({reportNumber,accessCode});
  } catch (e) { console.error("create report failed",e instanceof Error?e.name:"unknown"); return fail(res,500,"Laporan belum dapat dikirim. Silakan coba kembali."); }
});

async function authorizeTracking(reportNumber:string, accessCode:string) {
  const q = await db.collection("reports").where("reportNumber","==",reportNumber).limit(1).get();
  if (q.empty) return null;
  const report = q.docs[0], accessRef = db.collection("report_access").doc(report.id);
  const access = await accessRef.get(), data = access.data();
  if (!data || data.revoked === true) return null;
  const ok = constantTimeEqual(codeHash(accessCode),String(data.accessCodeHash||""));
  if (!ok) { await accessRef.update({failedAttempts:FieldValue.increment(1)}); return null; }
  await accessRef.update({failedAttempts:0,lastUsedAt:FieldValue.serverTimestamp()});
  return report;
}
app.post("/public/track", async (req,res) => {
  try {
    if (!(await verifyAppCheck(req))) return fail(res,403,"Verifikasi keamanan gagal.");
    if (!(await rateLimit(req,"track",20,15*60*1000))) return fail(res,429,"Terlalu banyak percobaan.");
    const num=clean(req.body?.reportNumber,40), code=clean(req.body?.accessCode,100);
    if (!num || !code) return fail(res,400,"Nomor laporan dan kode akses diperlukan.");
    const report=await authorizeTracking(num,code);
    if (!report) return fail(res,404,"Laporan tidak ditemukan atau kode akses tidak sesuai.");
    const d=report.data();
    const msgs=await db.collection("report_messages").where("reportId","==",report.id)
      .where("visibility","==","REPORTER_VISIBLE").orderBy("createdAt","asc").limit(50).get();
    return res.json({...publicReportData(d),messages:msgs.docs.map(x=>({message:x.data().message,createdAt:x.data().createdAt?.toDate?.().toISOString()||null}))});
  } catch { return fail(res,500,"Tidak dapat memeriksa laporan."); }
});
app.post("/public/messages", async (req,res) => {
  try {
    if (!(await verifyAppCheck(req))) return fail(res,403,"Verifikasi keamanan gagal.");
    if (!(await rateLimit(req,"message",15,15*60*1000))) return fail(res,429,"Terlalu banyak pesan.");
    const num=clean(req.body?.reportNumber,40), code=clean(req.body?.accessCode,100), message=clean(req.body?.message,1500);
    if (message.length<2) return fail(res,400,"Pesan terlalu singkat.");
    const report=await authorizeTracking(num,code);
    if (!report) return fail(res,404,"Laporan tidak ditemukan atau kode akses tidak sesuai.");
    await db.collection("report_messages").add({reportId:report.id,senderType:"REPORTER",message,visibility:"STAFF_ONLY",createdAt:FieldValue.serverTimestamp()});
    await db.collection("audit_logs").add({actorType:"REPORTER_TOKEN",action:"REPORTER_MESSAGE",reportId:report.id,createdAt:FieldValue.serverTimestamp()});
    return res.json({ok:true});
  } catch { return fail(res,500,"Pesan belum dapat dikirim."); }
});

app.use("/admin", staffAuth);
app.get("/admin/reports", async (req,res) => {
  const staff=(req as any).staff as Staff;
  if (!["SUPER_ADMIN","HEADMASTER","COORDINATOR","OFFICER","AUDITOR"].includes(staff.role)) return fail(res,403,"Akses tidak diizinkan.");
  const snap=await db.collection("reports").orderBy("createdAt","desc").limit(100).get();
  const reports=snap.docs.map(doc=>{const d=doc.data();return {id:doc.id,reportNumber:d.reportNumber,priority:d.priority,status:d.status,createdAt:d.createdAt?.toDate?.().toISOString()||null,bullyingTypes:d.bullyingTypes};});
  return res.json({reports});
});
app.patch("/admin/reports/:id/status", requireRole("SUPER_ADMIN","COORDINATOR","OFFICER"), async (req,res) => {
  const status=clean(req.body?.status,30);
  if (!Object.hasOwn(statusLabels,status)) return fail(res,400,"Status tidak valid.");
  const ref=db.collection("reports").doc(req.params.id), snap=await ref.get();
  if (!snap.exists) return fail(res,404,"Laporan tidak ditemukan.");
  const staff=(req as any).staff as Staff;
  await ref.update({status,updatedAt:FieldValue.serverTimestamp()});
  await db.collection("audit_logs").add({actorType:"STAFF",actorUid:staff.uid,action:"STATUS_CHANGED",reportId:ref.id,newStatus:status,createdAt:FieldValue.serverTimestamp()});
  return res.json({ok:true});
});
app.post("/admin/reports/:id/messages", requireRole("SUPER_ADMIN","COORDINATOR","OFFICER","COUNSELOR"), async (req,res) => {
  const message=clean(req.body?.message,1500), visibility=req.body?.visibility==="INTERNAL_ONLY"?"INTERNAL_ONLY":"REPORTER_VISIBLE";
  if (message.length<2) return fail(res,400,"Pesan terlalu singkat.");
  const staff=(req as any).staff as Staff;
  if (visibility==="INTERNAL_ONLY" && !["SUPER_ADMIN","COORDINATOR","COUNSELOR"].includes(staff.role)) return fail(res,403,"Akses tidak diizinkan.");
  const ref=db.collection("reports").doc(req.params.id), snap=await ref.get();
  if (!snap.exists) return fail(res,404,"Laporan tidak ditemukan.");
  await db.collection("report_messages").add({reportId:ref.id,senderType:"STAFF",senderUid:staff.uid,message,visibility:visibility==="INTERNAL_ONLY"?"INTERNAL_ONLY":"REPORTER_VISIBLE",createdAt:FieldValue.serverTimestamp()});
  await db.collection("audit_logs").add({actorType:"STAFF",actorUid:staff.uid,action:"MESSAGE_SENT",reportId:ref.id,createdAt:FieldValue.serverTimestamp()});
  return res.json({ok:true});
});
app.get("/admin/reports/:id/private", requireRole("SUPER_ADMIN","COORDINATOR","COUNSELOR"), async (req,res) => {
  const ref=db.collection("reports").doc(req.params.id), snap=await ref.get();
  if (!snap.exists) return fail(res,404,"Laporan tidak ditemukan.");
  const p=await db.collection("report_private").doc(ref.id).get();
  const staff=(req as any).staff as Staff;
  await db.collection("audit_logs").add({actorType:"STAFF",actorUid:staff.uid,action:"PRIVATE_IDENTITY_VIEWED",reportId:ref.id,createdAt:FieldValue.serverTimestamp()});
  return res.json({identity:p.exists?p.data():null});
});
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{console.error("api error",err instanceof Error?err.name:"unknown");return fail(res,500,"Terjadi kesalahan layanan.");});
export const api = onRequest({
  region:"asia-southeast1", cors:false, maxInstances:10,
  secrets:[pepper,waUrl,waToken,waSender,waRecipients],
  memory:"256MiB", timeoutSeconds:30
}, app);
