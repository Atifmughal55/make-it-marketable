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

  const trend = (v) =>
    v == null || v === 0
      ? "no change"
      : v > 0
        ? `▲ ${v.toLocaleString()}`
        : `▼ ${Math.abs(v).toLocaleString()}`;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-3xl font-extrabold">Saved apps</h1>
      {error && <p role="alert">{error}</p>}
      {!apps && !error && (
        <div className="h-28 animate-pulse rounded-2xl bg-line" />
      )}
      {apps?.length === 0 && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="mb-3">Nothing saved yet.</p>
          <Link to="/explore" className="font-bold text-accent">
            Discover apps
          </Link>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {apps?.map((a) => (
          <article
            key={a.id}
            className="pop space-y-3 rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex items-center gap-3">
              <img src={a.iconUrl} alt="" className="h-14 w-14 rounded-2xl" />
              <Link
                to={`/apps/${a.appId}`}
                className="min-w-0 flex-1 truncate font-bold"
              >
                {a.title}
              </Link>
              <button
                onClick={() => remove(a.id)}
                className="text-sm text-muted"
              >
                Remove
              </button>
            </div>
            {a.changes.map((c) => (
              <div
                key={c.country}
                className="flex justify-between rounded-xl bg-bg px-3 py-2 text-sm"
              >
                <strong>
                  {c.country} ★{" "}
                  {c.rating != null ? Number(c.rating).toFixed(2) : "—"}
                </strong>
                <span className="text-muted">
                  Ratings:{" "}
                  {c.ratingCountChange == null
                    ? "no history yet"
                    : trend(c.ratingCountChange)}
                </span>
              </div>
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}
