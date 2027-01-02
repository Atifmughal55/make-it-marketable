import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";
import { isNative } from "@/lib/platform";

const card = "rounded-xl border border-line bg-surface p-4";
const button =
  "rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent disabled:opacity-50";
const types = {
  daily_claim: "Daily credits",
  welcome_bonus: "Welcome bonus",
  purchase: "Purchase",
  admin_adjust: "Adjustment",
  growth: "Growth analysis",
  compare: "Compare",
  opportunity: "Opportunities",
  rising: "Rising apps",
  gap: "Country gap",
};

export default function CreditsPage() {
  const { wallet, claim, reload } = useWallet();
  const [packages, setPackages] = useState([]);
  const [pay, setPay] = useState({ payments: [], instructions: "" });
  const [chosen, setChosen] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPayments = () =>
    api("/credits/payments")
      .then(setPay)
      .catch((e) => setMessage(e.message));

  useEffect(() => {
    reload();
    // Play Store app mein bank transfer nahi dikhana
    if (isNative()) return;
    api("/credits/packages")
      .then((d) => setPackages(d.packages))
      .catch((e) => setMessage(e.message));
    loadPayments();
  }, [reload]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { transactionRef } = Object.fromEntries(new FormData(e.target));
    try {
      await api("/credits/payments", {
        method: "POST",
        body: { packageId: chosen.id, transactionRef },
      });
      setChosen(null);
      setMessage(
        "Payment submit ho gayi. Check hone ke baad credits add honge.",
      );
      await loadPayments();
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section
        className={`${card} flex flex-wrap items-center justify-between gap-3`}
      >
        <div>
          <p className="text-sm text-muted">Balance</p>
          <p className="text-4xl font-bold">{wallet?.balance ?? "…"}</p>
        </div>
        <button className={button} disabled={!wallet?.canClaim} onClick={claim}>
          {wallet?.canClaim
            ? "Claim daily credits"
            : wallet?.nextClaimAt
              ? "Kal dobara claim karein"
              : "Claim unavailable"}
        </button>
      </section>

      {message && (
        <p role="status" className="text-sm font-semibold">
          {message}
        </p>
      )}

      {packages.length > 0 && (
        <section className="grid gap-3 sm:grid-cols-2">
          {packages.map((p) => (
            <div key={p.id} className={card}>
              <h2 className="font-semibold">{p.name}</h2>
              <p>{p.credits} credits</p>
              <p className="mb-3 text-muted">
                {p.currency} {p.price.toLocaleString()}
              </p>
              <button className={button} onClick={() => setChosen(p)}>
                Buy
              </button>
            </div>
          ))}
        </section>
      )}

      {chosen && (
        <form onSubmit={submit} className={`${card} space-y-3`}>
          <h2 className="font-semibold">
            {chosen.name}: {chosen.currency} {chosen.price} bhejein
          </h2>
          <p className="whitespace-pre-line text-sm">
            {pay.instructions || "Payment details abhi set nahi hain."}
          </p>
          <input
            name="transactionRef"
            required
            minLength={6}
            maxLength={80}
            pattern="[A-Za-z0-9\-]+"
            placeholder="Transaction ID"
            className="w-full rounded-lg border border-line bg-surface p-2.5"
          />
          <div className="flex gap-2">
            <button className={button} disabled={busy || !pay.instructions}>
              Submit
            </button>
            <button type="button" onClick={() => setChosen(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {pay.payments.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 font-semibold">Payments</h2>
          {pay.payments.map((p) => (
            <p key={p.id} className="flex justify-between gap-2 py-1 text-sm">
              <span>
                {p.packageName}, {p.transactionRef}
              </span>
              <span>{p.status}</span>
            </p>
          ))}
        </section>
      )}

      <section className={card}>
        <h2 className="mb-2 font-semibold">History</h2>
        {wallet?.history.length === 0 && (
          <p className="text-sm text-muted">Abhi koi entry nahi.</p>
        )}
        {wallet?.history.map((h) => (
          <p key={h.id} className="flex justify-between gap-2 py-1 text-sm">
            <span>
              {types[h.type] || h.type},{" "}
              {new Date(h.createdAt).toLocaleDateString()}
            </span>
            <strong>
              {h.amount > 0 ? "+" : ""}
              {h.amount}
            </strong>
          </p>
        ))}
      </section>
    </div>
  );
}
