import { useState } from "react";
import { useLocation } from "react-router-dom";
import { KeyRound, LockKeyhole, MessageSquareLock, Search, Send, ShieldQuestion } from "lucide-react";
import { PublicShell } from "../components/Layout";
import { StatusBadge } from "../components/Badges";
import { api } from "../api";
import { STATUS_FLOW, formatDate } from "../lib/labels";

interface TrackMessage {
  message: string;
  senderType?: string;
  createdAt: string | null;
}

interface TrackResult {
  reportNumber: string;
  status: string;
  statusLabel: string;
  publicMessage: string;
  messages: TrackMessage[];
}

const LINEAR_STEPS = STATUS_FLOW.filter((s) => s !== "NEED_INFO");

export default function TrackPage() {
  const location = useLocation();
  const prefilledNum = (location.state as { num?: string } | null)?.num ?? "";
  const [num, setNum] = useState(prefilledNum);
  const [code, setCode] = useState("");
  const [data, setData] = useState<TrackResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function lookup() {
    setBusy(true);
    setErr("");
    try {
      const r = await api<TrackResult>("/public/track", {
        method: "POST",
        body: JSON.stringify({ reportNumber: num.trim(), accessCode: code.trim() }),
      });
      setData(r);
    } catch (e) {
      setData(null);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicShell>
      <div className="wrap-narrow" style={{ paddingBottom: 24 }}>
        <div className="page-head" style={{ padding: "var(--s5) 0 var(--s3)" }}>
          <h1>Cek perkembangan laporan.</h1>
          <p className="lede">
            Gunakan nomor laporan dan kode akses rahasiamu. Keduanya diberikan saat laporan
            berhasil dikirim.
          </p>
        </div>

        <section className="panel step-panel" aria-label="Buka laporan">
          {!data && (
            <>
              <h2>Buka laporanmu</h2>
              <p className="step-lede">
                Nomor laporan saja tidak cukup — kode rahasia adalah kuncinya.
              </p>
            </>
          )}
          <label className="field" style={{ marginTop: data ? 0 : "var(--s4)" }}>
            <span>Nomor laporan</span>
            <input
              className="input mono"
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              value={num}
              onChange={(e) => setNum(e.target.value)}
              placeholder="SYP-2026-XXXXXXXXXX"
              aria-describedby="format-nomor"
            />
            <span className="hint" id="format-nomor">
              Tertera pada tanda terima setelah kamu mengirim laporan.
            </span>
          </label>
          <label className="field">
            <span>Kode akses rahasia</span>
            <input
              className="input mono"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && num.trim() && code.trim()) lookup();
              }}
            />
          </label>
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: "var(--s4)" }}
            disabled={busy || !num.trim() || !code.trim()}
            onClick={lookup}
          >
            {busy ? "Memeriksa…" : "Periksa laporan"} <Search size={16} aria-hidden="true" />
          </button>
          {err && (
            <p className="form-alert" role="alert">
              <ShieldQuestion size={17} aria-hidden="true" />
              {err}
            </p>
          )}
        </section>

        {data && <TrackResultView data={data} onSent={lookup} num={num} code={code} />}
      </div>
    </PublicShell>
  );
}

function TrackResultView({
  data,
  onSent,
  num,
  code,
}: {
  data: TrackResult;
  onSent: () => void;
  num: string;
  code: string;
}) {
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState("");

  const linearIdx = LINEAR_STEPS.indexOf(data.status as (typeof LINEAR_STEPS)[number]);
  const doneCount = data.status === "CLOSED" ? LINEAR_STEPS.length : linearIdx === -1 ? 1 : linearIdx + 1;

  async function send() {
    setSending(true);
    setSendErr("");
    try {
      await api("/public/messages", {
        method: "POST",
        body: JSON.stringify({ reportNumber: num.trim(), accessCode: code.trim(), message: msg.trim() }),
      });
      setMsg("");
      onSent();
    } catch (e) {
      setSendErr((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="panel status-card" aria-live="polite">
      <div className="top">
        <span className="no">{data.reportNumber}</span>
        <StatusBadge status={data.status} />
      </div>

      <div className="stepper" aria-hidden="true">
        {LINEAR_STEPS.map((s, i) => (
          <span key={s} className={`seg ${i < doneCount ? "done" : ""}`} />
        ))}
      </div>
      <div className="stepper-labels">
        <span className={doneCount > 0 ? "done" : ""}>Diterima</span>
        <span className={doneCount >= 4 ? "done" : ""}>Ditangani</span>
        <span className={doneCount >= LINEAR_STEPS.length ? "done" : ""}>Ditutup</span>
      </div>

      <div className="status-line">
        <StatusBadge status={data.status} withLabel={false} />
        <b style={{ fontFamily: "var(--font-display)", fontSize: "var(--fs-small)" }}>
          {data.statusLabel}
        </b>
      </div>
      <p className="status-note">{data.publicMessage}</p>

      <div className="compose">
        <div className="label-row">
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "var(--fs-h3)", margin: 0 }}>
            <MessageSquareLock size={16} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />
            Percakapan dengan petugas
          </h3>
          <span className="count">{data.messages.length} pesan</span>
        </div>

        {data.messages.length === 0 ? (
          <p className="micro ink-3" style={{ marginTop: "var(--s3)" }}>
            <LockKeyhole size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
            Belum ada pesan. Petugas akan menghubungimu di sini menggunakan nama generik "Petugas
            SAHABAT YPM".
          </p>
        ) : (
          <div className="thread">
            {data.messages.map((m, i) => {
              const mine = m.senderType === "REPORTER";
              return (
                <div key={i} className={`msg ${mine ? "msg-me" : "msg-staff"}`}>
                  <div className="msg-meta">
                    <span className="who">{mine ? "Kamu" : "Petugas SAHABAT YPM"}</span>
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
          <span>Kirim pesan tambahan</span>
          <textarea
            className="textarea"
            rows={3}
            maxLength={1500}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="Contoh: masih terjadi saat jam istirahat di area kantin …"
          />
          <span className="hint">{msg.trim().length}/1500 — hindari menuliskan data sensitif yang tidak perlu.</span>
        </label>
        {sendErr && (
          <p className="form-alert" role="alert">
            <ShieldQuestion size={17} aria-hidden="true" />
            {sendErr}
          </p>
        )}
        <button
          className="btn btn-primary"
          disabled={sending || msg.trim().length < 2}
          onClick={send}
        >
          {sending ? "Mengirim…" : "Kirim pesan"} <Send size={16} aria-hidden="true" />
        </button>
        <p className="hint" style={{ marginTop: "var(--s2)" }}>
          <KeyRound size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
          Percakapan ini terlindungi kode aksesmu dan hanya dapat dibaca petugas berwenang.
        </p>
      </div>
    </section>
  );
}
