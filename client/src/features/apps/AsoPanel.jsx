import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";

export default function AsoPanel({ appId }) {
  const { reload } = useWallet();
  const [audit, setAudit] = useState(undefined);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setMessage("");
    try {
      setAudit((await api(`/apps/${encodeURIComponent(appId)}/aso`)).audit);
      await reload();
    } catch (e) {
      setMessage(e.status === 402 ? "Not enough credits." : e.message);
    }
    setBusy(false);
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
      <h2 className="text-lg font-bold">Store listing audit</h2>
      {!audit && (
        <button
          onClick={run}
          disabled={busy}
          className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-on-accent disabled:opacity-50"
        >
          {busy ? "Checking…" : "Run audit"}
        </button>
      )}
      {message && <p role="alert">{message}</p>}
      {audit === null && (
        <p>No description available yet. No credits were used.</p>
      )}
      {audit && (
        <div className="pop space-y-3">
          <p className="font-display text-4xl font-extrabold text-accent">
            {audit.score}
            <span className="text-lg text-muted"> / 100</span>
          </p>
          {audit.checks.map((c) => (
            <div key={c.label} className="flex gap-3">
              {c.passed ? (
                <CheckCircle2 className="shrink-0 text-accent" />
              ) : (
                <XCircle className="shrink-0 text-red-500" />
              )}
              <div>
                <p className="font-semibold">{c.label}</p>
                {!c.passed && <p className="text-sm text-muted">{c.tip}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
