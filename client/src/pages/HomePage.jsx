import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Sparkles, Star } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useWallet } from "@/features/credits/WalletContext";
import { api } from "@/api/client";

const card = "rounded-xl border border-line bg-surface p-4";

export default function HomePage() {
  const { user } = useAuth();
  const { wallet, claim } = useWallet();
  const [watched, setWatched] = useState(null);

  useEffect(() => {
    api("/watchlist")
      .then((d) => setWatched(d.apps.length))
      .catch(() => {});
  }, []);

  const actions = [
    ["/explore", Compass, "Explore apps", "Search aur filters"],
    [
      "/insights",
      Sparkles,
      "Find opportunities",
      "Rising apps aur country gap",
    ],
    [
      "/watchlist",
      Star,
      "Your watchlist",
      watched == null ? "…" : `${watched} apps`,
    ],
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Salam, {user.name}</h1>

      <section
        className={`${card} flex flex-wrap items-center justify-between gap-3`}
      >
        <p>
          <span className="text-3xl font-bold">{wallet?.balance ?? "…"}</span>{" "}
          credits
        </p>
        {wallet?.canClaim ? (
          <button
            onClick={claim}
            className="rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent"
          >
            Claim daily credits
          </button>
        ) : (
          <Link to="/credits" className="text-accent underline">
            Credits dekhein
          </Link>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        {actions.map(([to, Icon, title, text]) => (
          <Link key={to} to={to} className={card}>
            <Icon className="mb-2 text-accent" />
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
