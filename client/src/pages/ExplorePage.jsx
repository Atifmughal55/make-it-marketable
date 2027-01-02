import { useEffect, useState } from "react";
import { api } from "@/api/client";
import AppCard from "@/features/apps/AppCard";
import { RotateCcw } from "lucide-react";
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

const defaults = {
  search: "",
  platform: "",
  appType: "",
  country: "",
  sortBy: "createdAt",
  page: 1,
};
export default function ExplorePage() {
  const [filters, setFilters] = useState(defaults);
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
  // page badalna filter nahi gina jata
  const changed = Object.keys(defaults).some(
    (key) => key !== "page" && filters[key] !== defaults[key],
  );
  const chips = [
    ["Recently added", "createdAt"],
    ["New releases", "releaseDate"],
    ["Top rated", "rating"],
    ["Most rated", "ratingCount"],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold">Discover apps</h1>
        <p className="text-muted">
          {page
            ? `${page.totalItems.toLocaleString()} apps to explore`
            : "Searching…"}
        </p>
      </div>

      <input
        className={`${field} py-3.5 text-base`}
        placeholder="Search by app name"
        value={filters.search}
        onChange={(e) => set("search", e.target.value)}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {chips.map(([label, value]) => (
          <button
            key={value}
            onClick={() => set("sortBy", value)}
            aria-pressed={filters.sortBy === value}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
              filters.sortBy === value
                ? "border-accent bg-accent text-on-accent"
                : "border-line bg-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {["platform", "appType", "country"].map((key) => (
          <select
            key={key}
            aria-label={key}
            className={field}
            value={filters[key]}
            onChange={(e) => set(key, e.target.value)}
          >
            {selects[key].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        ))}
      </div>
      {changed && (
        <button
          onClick={() => setFilters(defaults)}
          className="flex items-center gap-2 text-sm font-semibold text-accent"
        >
          <RotateCcw size={16} /> Reset filters
        </button>
      )}

      {error && <p role="alert">{error}</p>}
      {data?.apps.length === 0 && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <p>No apps found.</p>
          <button
            onClick={() => setFilters(defaults)}
            className="mt-2 font-semibold text-accent"
          >
            Reset filters
          </button>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {!data &&
          !error &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-line" />
          ))}
        {data?.apps.map((app, i) => (
          <AppCard key={app.id} app={app} index={i} />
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
            {page.currentPage} of {page.totalPages}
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
