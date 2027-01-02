import { useEffect, useState } from "react";
import { api } from "@/api/client";
import AppCard from "@/features/apps/AppCard";

const field =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";

const selects = {
  platform: [
    ["", "All platforms"],
    ["ios", "iOS"],
    ["android", "Android"],
  ],
  appType: [
    ["", "Apps and games"],
    ["app", "Apps"],
    ["game", "Games"],
  ],
  country: [
    ["", "All countries"],
    ["US", "US"],
    ["GB", "UK"],
    ["PK", "Pakistan"],
    ["CA", "Canada"],
    ["AU", "Australia"],
  ],
  sortBy: [
    ["createdAt", "Recently added"],
    ["releaseDate", "Newly released"],
    ["rating", "Top rated"],
    ["ratingCount", "Most rated"],
  ],
};

export default function ExplorePage() {
  const [filters, setFilters] = useState({
    search: "",
    platform: "",
    appType: "",
    country: "",
    sortBy: "createdAt",
    page: 1,
  });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let old = false;
    const timer = setTimeout(() => {
      const query = new URLSearchParams(
        Object.entries(filters).filter(([, value]) => value !== ""),
      );
      setError("");
      api(`/apps?${query}`)
        .then((result) => !old && setData(result))
        .catch((e) => !old && setError(e.message));
    }, 300);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [filters]);

  const set = (key, value) => setFilters({ ...filters, page: 1, [key]: value });
  const page = data?.pagination;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <h1 className="text-2xl font-bold">Explore apps</h1>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <input
          className={`${field} col-span-2 lg:col-span-1`}
          placeholder="Search apps"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
        />
        {Object.entries(selects).map(([key, options]) => (
          <select
            key={key}
            aria-label={key}
            className={field}
            value={filters[key]}
            onChange={(e) => set(key, e.target.value)}
          >
            {options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        ))}
      </div>

      {error && <p role="alert">{error}</p>}
      {!data && !error && <p className="text-muted">Loading…</p>}
      {data?.apps.length === 0 && <p>Koi app nahi mili. Filters kam karein.</p>}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data?.apps.map((app) => (
          <AppCard key={app.id} app={app} />
        ))}
      </div>

      {page && page.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button
            className={`${field} w-auto disabled:opacity-40`}
            disabled={!page.hasPreviousPage}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
          >
            Previous
          </button>
          <span>
            {page.currentPage} / {page.totalPages}
          </span>
          <button
            className={`${field} w-auto disabled:opacity-40`}
            disabled={!page.hasNextPage}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
