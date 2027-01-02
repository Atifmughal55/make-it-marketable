import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Star } from "lucide-react";
import { api } from "@/api/client";

export default function AppCard({ app, index = 0 }) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaved(true); // foran jawab, fail ho to wapas
    setError("");
    try {
      await api(`/watchlist/${app.id}`, { method: "POST" });
    } catch (e) {
      setSaved(false);
      setError(e.message);
    }
  }

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      className="pop relative rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-1 hover:shadow-lg"
    >
      <Link to={`/apps/${app.appId}`} className="flex gap-3 pr-10">
        <img
          src={app.iconUrl}
          alt=""
          loading="lazy"
          className="h-16 w-16 rounded-2xl"
        />
        <div className="min-w-0">
          <h2 className="truncate font-bold">{app.title}</h2>
          <p className="truncate text-sm text-muted">{app.developer}</p>
          <div className="mt-1 flex items-center gap-2 text-sm">
            <span className="rounded-full bg-bg px-2 py-0.5">
              {app.platform === "ios" ? "iOS" : "Android"}
            </span>
            <span className="flex items-center gap-1">
              <Star size={14} className="fill-amber-400 text-amber-400" />
              {app.latestAverageRating != null
                ? Number(app.latestAverageRating).toFixed(1)
                : "No rating"}
            </span>
          </div>
        </div>
      </Link>
      <button
        onClick={save}
        aria-label={`Save ${app.title}`}
        aria-pressed={saved}
        className="absolute top-3 right-3 p-2 text-accent transition active:scale-125"
      >
        <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs">
          {error}
        </p>
      )}
    </article>
  );
}
