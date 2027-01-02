import { useState } from "react";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";

export default function RankPanel({ appId }) {
  const { reload } = useWallet();
  const [country, setCountry] = useState("US");
  const [history, setHistory] = useState(null);
  const [message, setMessage] = useState("");

  async function open() {
    setMessage("");
    try {
      const data = await api(
        `/apps/${encodeURIComponent(appId)}/rank-history?country=${country}`,
      );
      setHistory(data.history);
      await reload();
    } catch (e) {
      setMessage(e.status === 402 ? "Not enough credits." : e.message);
    }
  }

  // Rank 1 sab se upar dikhta hai
  const worst = Math.max(2, ...(history || []).map((h) => h.rank));
  const points = (history || [])
    .map(
      (h, i) =>
        `${(i / Math.max(1, history.length - 1)) * 100},${((h.rank - 1) / (worst - 1)) * 36 + 2}`,
    )
    .join(" ");

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
      <h2 className="text-lg font-bold">Rank history (Top free)</h2>
      <div className="flex gap-2">
        <select
          aria-label="Country"
          className="rounded-xl border border-line bg-surface p-2"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setHistory(null);
          }}
        >
          {["US", "GB", "PK", "CA", "AU"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button
          onClick={open}
          className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-on-accent"
        >
          Show history
        </button>
      </div>
      {message && <p role="alert">{message}</p>}
      {history && history.length < 2 && (
        <p>Not enough chart history yet. No credits were used.</p>
      )}
      {history?.length > 1 && (
        <>
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="pop h-40 w-full text-accent"
            role="img"
            aria-label="Chart rank over time"
          >
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="flex justify-between text-sm text-muted">
            <span>
              {history[0].recordedAt}: #{history[0].rank}
            </span>
            <span>
              {history.at(-1).recordedAt}: #{history.at(-1).rank}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
