import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";

const signed = (v) => (v == null ? "—" : v > 0 ? `+${v}` : `${v}`);

export default function WatchlistPage() {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/watchlist")
      .then((d) => setApps(d.apps))
      .catch((e) => setError(e.message));
  }, []);

  const remove = (id) =>
    api(`/watchlist/${id}`, { method: "DELETE" })
      .then(() => setApps((list) => list.filter((a) => a.id !== id)))
      .catch((e) => setError(e.message));

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Watchlist</h1>
      {error && <p role="alert">{error}</p>}
      {!apps && !error && <p className="text-muted">Loading…</p>}
      {apps?.length === 0 && (
        <p>
          Abhi koi app nahi.{" "}
          <Link to="/explore" className="text-accent underline">
            Explore
          </Link>{" "}
          mein star dabayein.
        </p>
      )}

      {apps?.map((a) => (
        <article
          key={a.id}
          className="space-y-2 rounded-xl border border-line bg-surface p-4"
        >
          <div className="flex items-center gap-3">
            <img src={a.iconUrl} alt="" className="h-12 w-12 rounded-xl" />
            <Link
              to={`/apps/${a.appId}`}
              className="min-w-0 flex-1 truncate font-semibold"
            >
              {a.title}
            </Link>
            <button onClick={() => remove(a.id)} className="text-sm text-muted">
              Remove
            </button>
          </div>
          {a.changes.map((c) => (
            <p key={c.country} className="text-sm">
              <strong>{c.country}</strong>: ★{" "}
              {c.rating != null ? Number(c.rating).toFixed(2) : "—"} (
              {signed(c.ratingChange)}), ratings {signed(c.ratingCountChange)}
              {a.platform === "android" &&
                `, installs ${signed(c.installsChange)}`}
            </p>
          ))}
          {a.changes.length === 0 && (
            <p className="text-sm text-muted">Data abhi nahi.</p>
          )}
        </article>
      ))}
    </div>
  );
}
