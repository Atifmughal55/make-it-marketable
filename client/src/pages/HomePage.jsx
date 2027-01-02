import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Coins, Gift, Lock, Unlock } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { useWallet } from "@/features/credits/WalletContext";

const reports = [
  ["opportunity", "Weak competitors", "Popular apps users rate poorly"],
  ["rising", "Rising apps", "What is climbing the charts"],
  ["gap", "Country gaps", "Charting in one market, not another"],
];
const card = "rounded-2xl border border-line bg-surface p-5";

// Number ko purani value se nayi tak ginta hai
function useCountUp(target = 0) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const begin = from.current;
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(Math.max((now - start) / 700, 0), 1);
      from.current = Math.round(begin + (target - begin) * progress);
      setValue(from.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export default function HomePage() {
  const { user } = useAuth();
  const { wallet, claim } = useWallet();
  const [prices, setPrices] = useState({});
  const [saved, setSaved] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [burst, setBurst] = useState(false);
  const balance = wallet?.balance ?? 0;
  const shown = useCountUp(balance);

  useEffect(() => {
    api("/credits/prices")
      .then((d) => setPrices(d.prices))
      .catch(() => {});
    api("/watchlist")
      .then((d) => setSaved(d.apps.length))
      .catch(() => {});
  }, []);

  async function collect() {
    setClaiming(true);
    await claim();
    setClaiming(false);
    setBurst(true);
    setTimeout(() => setBurst(false), 900);
  }

  const steps = [
    ["Verify your email", user.isEmailVerified, "/"],
    ["Save your first app", saved > 0, "/explore"],
    [
      "Unlock your first report",
      wallet?.history.some((h) => h.amount < 0 && h.type !== "admin_adjust"),
      "/insights",
    ],
  ];
  const done = steps.filter((s) => s[1]).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="pop relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5b3df5] to-[#2a1a8f] p-6 text-white md:p-10">
        <p className="opacity-80">Welcome back, {user.name}</p>
        <p className="mt-2 font-display text-6xl font-extrabold tabular-nums">
          {shown}
        </p>
        <p className="mb-5">credits ready to use</p>
        {wallet?.canClaim ? (
          <button
            onClick={collect}
            disabled={claiming}
            className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#2a1a8f] transition active:scale-95"
          >
            <Gift size={20} />
            {claiming ? "Claiming…" : "Claim daily reward"}
          </button>
        ) : (
          <p className="text-sm opacity-80">
            {wallet?.nextClaimAt ? "Reward claimed. Come back tomorrow." : ""}
          </p>
        )}
        {burst &&
          [20, 35, 50, 65, 80].map((left) => (
            <Coins
              key={left}
              className="coin absolute bottom-8 text-amber-300"
              style={{ left: `${left}%` }}
            />
          ))}
      </section>

      {done < steps.length && wallet && (
        <section className={`${card} pop`}>
          <h2 className="text-lg font-bold">
            Getting started ({done}/{steps.length})
          </h2>
          <div className="my-3 h-2 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full bg-accent transition-all duration-700"
              style={{ width: `${(done / steps.length) * 100}%` }}
            />
          </div>
          {steps.map(([label, ok, to]) => (
            <Link key={label} to={to} className="flex items-center gap-3 py-2">
              {ok ? (
                <CheckCircle2 className="text-accent" />
              ) : (
                <Circle className="text-muted" />
              )}
              <span className={ok ? "text-muted line-through" : ""}>
                {label}
              </span>
            </Link>
          ))}
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {reports.map(([key, title, text], index) => {
          const price = prices[key];
          const ready =
            user.role === "admin" || (price != null && balance >= price);
          return (
            <Link
              key={key}
              to={`/insights?tab=${key}`}
              style={{ animationDelay: `${index * 80}ms` }}
              className={`${card} pop transition hover:-translate-y-1 hover:shadow-xl`}
            >
              {ready ? (
                <Unlock className="text-accent" />
              ) : (
                <Lock className="text-muted" />
              )}
              <h2 className="mt-3 text-lg font-bold">{title}</h2>
              <p className="text-sm text-muted">{text}</p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-bg">
                <div
                  className="h-full bg-accent transition-all duration-700"
                  style={{
                    width: `${ready ? 100 : price ? (balance / price) * 100 : 0}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-sm font-semibold">
                {price == null
                  ? "…"
                  : ready
                    ? "Ready to unlock"
                    : `${price - balance} more credits needed`}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
