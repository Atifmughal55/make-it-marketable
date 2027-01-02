import { useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { api } from "@/api/client";

export default function AppCard({ app }) {
  const [note, setNote] = useState("");

  const watch = () =>
    api(`/watchlist/${app.id}`, { method: "POST" })
      .then(() => setNote("Saved"))
      .catch((e) => setNote(e.message));

  return (
    <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <img
        src={app.iconUrl}
        alt=""
        loading="lazy"
        className="h-14 w-14 rounded-xl"
      />
      <Link to={`/apps/${app.appId}`} className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{app.title}</h2>
        <p className="truncate text-sm text-muted">{app.developer}</p>
        <p className="text-sm">
          {app.platform === "ios" ? "iOS" : "Android"}, ★{" "}
          {app.latestAverageRating != null
            ? Number(app.latestAverageRating).toFixed(1)
            : "—"}
        </p>
        {note && (
          <p role="status" className="text-xs text-accent">
            {note}
          </p>
        )}
      </Link>
      <button
        onClick={watch}
        aria-label={`Add ${app.title} to watchlist`}
        className="p-2 text-accent"
      >
        <Star size={20} fill={note === "Saved" ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
