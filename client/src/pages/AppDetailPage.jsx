import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api/client";
import GrowthPanel from "@/features/apps/GrowthPanel";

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

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/explore" className="text-sm text-accent">
        Back to Explore
      </Link>

      <header className="flex flex-wrap items-center gap-4">
        <img src={app.iconUrl} alt="" className="h-20 w-20 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">{app.title}</h1>
          <p className="text-muted">{app.developer}</p>
          <p className="text-sm">
            {app.category}, {app.platform === "ios" ? "iOS" : "Android"},
            released {app.releaseDate || "—"}
          </p>
        </div>
        <button
          onClick={watch}
          className="rounded-lg border border-line bg-surface px-4 py-2 text-sm"
        >
          Watch
        </button>
      </header>
      {saved && (
        <p role="status" className="text-sm text-accent">
          {saved}
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {app.metrics.map((m) => (
          <div
            key={m.countryCode}
            className="rounded-xl border border-line bg-surface p-4"
          >
            <h2 className="font-semibold">
              {m.country?.name || m.countryCode}
            </h2>
            <p>
              ★{" "}
              {m.averageRating != null
                ? Number(m.averageRating).toFixed(2)
                : "—"}
            </p>
            <p className="text-sm text-muted">
              {number(m.ratingCount)} ratings
            </p>
            {app.platform === "android" && (
              <p className="text-sm text-muted">
                {number(m.installs)}+ installs
              </p>
            )}
          </div>
        ))}
        {app.metrics.length === 0 && (
          <p className="text-muted">Is app ke metrics abhi nahi hain.</p>
        )}
      </section>

      <GrowthPanel key={app.appId} appId={app.appId} />

      {app.description && (
        <details className="rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer font-semibold">
            Description
          </summary>
          <p className="mt-2 whitespace-pre-line text-sm">{app.description}</p>
        </details>
      )}
    </div>
  );
}
