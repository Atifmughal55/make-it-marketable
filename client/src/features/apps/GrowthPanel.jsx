import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";

const labels = {
  rating: "Rating",
  ratingCount: "Rating count",
  installs: "Installs",
};

export default function GrowthPanel({ appId }) {
  const { reload } = useWallet();
  const [price, setPrice] = useState(null);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/credits/prices")
      .then((d) => setPrice(d.prices.growth))
      .catch(() => {});
  }, []);

  async function open() {
    setBusy(true);
    setMessage("");
    try {
      const result = await api(`/apps/${encodeURIComponent(appId)}/growth`);
      setData(result);
      await reload();
    } catch (e) {
      setMessage(
        e.status === 402
          ? "Not enough credits. Claim your daily reward or buy a package."
          : e.message,
      );
    }
    setBusy(false);
  }

  const ready = data?.growth.filter((g) => g.status === "success") || [];

  return (
    <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <h2 className="font-semibold">Growth analysis</h2>
      {!data && (
        <button
          onClick={open}
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent disabled:opacity-50"
        >
          {busy
            ? "Loading…"
            : `Unlock growth${price != null ? ` (${price} credits)` : ""}`}
        </button>
      )}
      {message && (
        <p role="alert" className="text-sm">
          {message}
        </p>
      )}
      {data && ready.length === 0 && (
        <p className="text-sm">
          Not enough history yet (needs two days). No credits were used.
        </p>
      )}
      {ready.map((g) => (
        <div key={g.countryCode} className="pop space-y-2">
          <h3 className="text-sm font-semibold">
            {g.countryCode}: {g.previousDate} to {g.currentDate}
          </h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.entries(labels).map(([key, label]) => {
              const m = g.metrics[key];
              if (m?.change == null) return null;
              return (
                <div key={key} className="rounded-xl bg-bg p-3">
                  <p className="text-sm text-muted">{label}</p>
                  <p className="font-bold">
                    {m.previousValue.toLocaleString()} →{" "}
                    {m.currentValue.toLocaleString()}
                  </p>
                  <p className="text-sm font-semibold text-accent">
                    {m.change > 0 ? "▲ +" : m.change < 0 ? "▼ " : "No change "}
                    {m.change !== 0 &&
                      Number(m.change.toFixed(2)).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
