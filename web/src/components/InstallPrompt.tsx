import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "sahabat-ypm:install-dismissed";
const INSTALLED_KEY = "sahabat-ypm:installed";

function stored(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function store(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    /* mode privat — abaikan */
  }
}

/**
 * Banner "Pasang aplikasi" untuk Android Chrome (PWA).
 * Hanya muncul saat browser menawarkan pemasangan (beforeinstallprompt)
 * dan pengguna belum menolak/memasangnya.
 */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => stored(DISMISS_KEY) || stored(INSTALLED_KEY));

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      store(INSTALLED_KEY);
      setDeferred(null);
      setDismissed(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!deferred || dismissed) return null;

  async function install() {
    try {
      await deferred?.prompt();
      const choice = await deferred?.userChoice;
      if (choice?.outcome === "accepted") {
        store(INSTALLED_KEY);
        setDismissed(true);
      }
    } catch {
      /* pengguna membatalkan — banner tetap dapat ditutup manual */
    }
    setDeferred(null);
  }

  function close() {
    store(DISMISS_KEY);
    setDismissed(true);
    setDeferred(null);
  }

  return (
    <div className="install-bar" role="dialog" aria-label="Pasang aplikasi SAHABAT YPM">
      <img src="/logo.jpg" alt="" width={46} height={46} />
      <div className="txt">
        <b>Pasang SAHABAT YPM</b>
        <span>Akses cepat dari layar utama HP Android-mu.</span>
      </div>
      <button type="button" className="btn btn-primary" style={{ minHeight: 44, flex: "none" }} onClick={install}>
        <Download size={16} aria-hidden="true" /> Pasang
      </button>
      <button type="button" className="close" onClick={close} aria-label="Tutup tawaran pemasangan">
        <X size={19} aria-hidden="true" />
      </button>
    </div>
  );
}
