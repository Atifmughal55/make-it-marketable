import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api/client";
import GrowthPanel from "@/features/apps/GrowthPanel";
import RankPanel from "../features/apps/RankPanel";
import AsoPanel from "../features/apps/AsoPanel";

const number = (v) => (v == null ? "—" : Number(v).toLocaleString());

export default function AppDetailPage() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    let old = false;
    setApp(null);
    setError("");
    setSaved("");
    api(`/apps/${encodeURIComponent(id)}`)
      .then((d) => !old && setApp(d.app))
      .catch((e) => !old && setError(e.message));
    return () => {
      old = true;
    };
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!app) return <p className="text-muted">Loading…</p>;

  const watch = () =>
    api(`/watchlist/${app.id}`, { method: "POST" })
      .then(() => setSaved("Watchlist mein add ho gayi"))
      .catch((e) => setSaved(e.message));

  const rated = app.metrics.filter((m) => m.averageRating != null);
  const total = app.metrics.reduce(
    (sum, m) => sum + Number(m.ratingCount || 0),
    0,
  );
  const average = rated.length
    ? rated.reduce((sum, m) => sum + Number(m.averageRating), 0) / rated.length
    : null;
  const tiles = [
    ["Average rating", average ? average.toFixed(2) : "—"],
    ["Total ratings", total ? total.toLocaleString() : "—"],
    ["Countries tracked", app.metrics.length],
    ["Released", app.releaseDate || "—"],
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to="/explore" className="text-sm font-semibold text-accent">
        Back to Discover
      </Link>

      <header className="pop flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-br from-[#5b3df5] to-[#2a1a8f] p-6 text-white">
        <img
          src={app.iconUrl}
          alt=""
          className="h-24 w-24 rounded-3xl shadow-lg"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold md:text-3xl">{app.title}</h1>
          <p className="opacity-80">{app.developer}</p>
          <p className="text-sm opacity-80">
            {app.category}, {app.platform === "ios" ? "iOS" : "Android"}
          </p>
        </div>
        <button
          onClick={watch}
          className="rounded-xl bg-white px-5 py-2.5 font-bold text-[#2a1a8f] transition active:scale-95"
        >
          Save app
        </button>
      </header>
      {saved && (
        <p role="status" className="text-sm text-accent">
          {saved}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-sm text-muted">{label}</p>
            <p className="font-display text-xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">Rating by country</h2>
        {rated.length === 0 && (
          <p className="text-muted">No rating data yet.</p>
        )}
        {rated.map((m) => (
          <div key={m.countryCode}>
            <div className="flex justify-between text-sm">
              <span>{m.country?.name || m.countryCode}</span>
              <strong>{Number(m.averageRating).toFixed(2)} / 5</strong>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent transition-all duration-700"
                style={{ width: `${(Number(m.averageRating) / 5) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </section>

      <GrowthPanel key={app.appId} appId={app.appId} />
      <RankPanel key={`rank-${app.appId}`} appId={app.appId} />
      <AsoPanel key={`aso-${app.appId}`} appId={app.appId} />
      {app.description && (
        <details className="rounded-2xl border border-line bg-surface p-5">
          <summary className="cursor-pointer font-bold">About this app</summary>
          <p className="mt-3 whitespace-pre-line text-sm text-muted">
            {app.description}
          </p>
        </details>
      )}
    </div>
  );
}
