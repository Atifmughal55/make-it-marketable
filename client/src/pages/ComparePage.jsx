import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trophy, X } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { useWallet } from "@/features/credits/WalletContext";

const field = "w-full rounded-xl border border-line bg-surface px-4 py-3";

export default function ComparePage() {
  const { user } = useAuth();
  const { wallet, reload } = useWallet();
  const [search, setSearch] = useState("");
  const [found, setFound] = useState([]);
  const [picked, setPicked] = useState([]);
  const [country, setCountry] = useState("US");
  const [prices, setPrices] = useState({});
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/credits/prices")
      .then((d) => setPrices(d.prices))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (search.trim().length < 2) {
      setFound([]);
      return;
    }
    let old = false;
    const timer = setTimeout(() => {
      api(`/apps?${new URLSearchParams({ search, limit: 6 })}`)
        .then((d) => !old && setFound(d.apps))
        .catch((e) => !old && setMessage(e.message));
    }, 300);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [search]);

  const change = (next) => {
    setPicked(next);
    setResult(null);
    setMessage("");
  };
  const add = (app) => {
    if (picked.length < 5 && !picked.some((p) => p.id === app.id))
      change([...picked, app]);
    setSearch("");
  };
  const cost = picked.length > 2 ? prices.compareMany : prices.compare2;

  async function run() {
    setBusy(true);
    setMessage("");
    try {
      const query = new URLSearchParams({
        ids: picked.map((p) => p.id).join(","),
        country,
      });
      setResult((await api(`/apps/compare?${query}`)).comparison);
      await reload();
    } catch (e) {
      setMessage(e.status === 402 ? "Not enough credits." : e.message);
    }
    setBusy(false);
  }

  const metric = (app, key) => {
    const value = app.latestMetricsByCountry[country]?.[key];
    return value == null ? null : Number(value);
  };
  const rows = [
    ["Rating", "averageRating"],
    ["Rating count", "ratingCount"],
    ["Installs", "installs"],
  ];
  const hasData = result?.some((a) => a.latestMetricsByCountry[country]);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold">Compare apps</h1>
        <p className="text-muted">Pick 2 to 5 apps and see who is ahead.</p>
      </div>

      <div className="relative">
        <input
          className={field}
          placeholder="Search an app to add"
          value={search}
          disabled={picked.length >= 5}
          onChange={(e) => setSearch(e.target.value)}
        />
        {found.length > 0 && search && (
          <ul className="absolute z-10 mt-1 w-full rounded-xl border border-line bg-surface shadow-lg">
            {found.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => add(a)}
                  className="flex w-full items-center gap-3 p-3 text-left hover:bg-bg"
                >
                  <img src={a.iconUrl} alt="" className="h-9 w-9 rounded-lg" />
                  <span className="min-w-0 flex-1 truncate">
                    {a.title} ({a.platform})
                  </span>
                  <Plus size={18} className="text-accent" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {picked.map((a) => (
          <button
            key={a.id}
            onClick={() => change(picked.filter((p) => p.id !== a.id))}
            className="pop flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-3 pl-1.5 text-sm"
          >
            <img src={a.iconUrl} alt="" className="h-6 w-6 rounded-full" />
            {a.title}
            <X size={14} />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Country"
          className="rounded-xl border border-line bg-surface p-3"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setResult(null);
          }}
        >
          {["US", "GB", "PK", "CA", "AU"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button
          onClick={run}
          disabled={picked.length < 2 || busy}
          className="rounded-xl bg-accent px-5 py-3 font-bold text-on-accent active:scale-95 disabled:opacity-50"
        >
          {busy
            ? "Comparing…"
            : `Compare${user.role !== "admin" && cost != null && picked.length > 1 ? ` (${cost} credits)` : ""}`}
        </button>
        <span className="self-center text-sm text-muted">
          Balance: {wallet?.balance ?? "…"}
        </span>
      </div>

      {message && (
        <p role="alert">
          {message}{" "}
          <Link to="/credits" className="font-bold text-accent">
            Get credits
          </Link>
        </p>
      )}
      {result && !hasData && <p>No data for these apps in {country}.</p>}

      {hasData && (
        <div className="pop overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-max text-center text-sm">
            <thead>
              <tr>
                <th className="p-3" />
                {result.map((a) => (
                  <th key={a.id} className="max-w-36 p-3">
                    <img
                      src={a.iconUrl}
                      alt=""
                      className="mx-auto mb-1 h-12 w-12 rounded-xl"
                    />
                    <span className="block truncate">{a.title}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, key]) => {
                const best = Math.max(
                  ...result.map((a) => metric(a, key) ?? -1),
                );
                return (
                  <tr key={key} className="border-t border-line">
                    <th className="p-3 text-left text-muted">{label}</th>
                    {result.map((a) => {
                      const value = metric(a, key);
                      return (
                        <td
                          key={a.id}
                          className={`p-3 ${value === best ? "font-bold text-accent" : ""}`}
                        >
                          {value === best && (
                            <Trophy size={14} className="mr-1 inline" />
                          )}
                          {value == null ? "—" : value.toLocaleString()}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
