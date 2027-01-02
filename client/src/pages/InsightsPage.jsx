import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";
import { useRef } from "react";
import { Globe, Lock, Target, TrendingUp } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
const countries = [
  ["US", "US"],
  ["GB", "UK"],
  ["PK", "Pakistan"],
  ["CA", "Canada"],
  ["AU", "Australia"],
];
const platforms = [
  ["ios", "iOS"],
  ["android", "Android"],
];
const charts = [
  ["free", "Top free"],
  ["paid", "Top paid"],
  ["grossing", "Top grossing"],
];
const select = (name, label, options, value) => ({
  name,
  label,
  options,
  value,
});

const reports = {
  opportunity: {
    title: "Opportunities",
    path: "opportunities",
    price: "opportunity",
    help: "Popular apps with weak ratings. The score is an estimate.", // opportunity
    fields: [
      select("country", "Country", countries, "US"),
      select("platform", "Platform", platforms, "ios"),
      select(
        "maxRating",
        "Max rating",
        [
          ["4", "4.0"],
          ["3.5", "3.5"],
          ["4.5", "4.5"],
        ],
        "4",
      ),
      select(
        "minRatings",
        "Min ratings",
        [
          ["1000", "1,000+"],
          ["100", "100+"],
          ["10000", "10,000+"],
        ],
        "1000",
      ),
    ],
    rows: (d) => d.opportunities,
    info: (a) =>
      `★ ${Number(a.averageRating).toFixed(1)}, ${Number(a.ratingCount).toLocaleString()} ratings, score ${a.score}`,
  },
  rising: {
    title: "Rising apps",
    path: "rising",
    price: "rising",
    help: "Apps climbing or newly entering the chart in the last 7 days.", // rising
    fields: [
      select("country", "Country", countries, "US"),
      select("platform", "Platform", platforms, "ios"),
      select("chartType", "Chart", charts, "free"),
    ],
    rows: (d) => [...d.rising, ...d.newEntries],
    info: (a) =>
      a.previousRank == null
        ? `New at #${a.rank}`
        : `#${a.rank}, ${a.change} places up`,
  },
  gap: {
    title: "Country gap",
    path: "country-gap",
    price: "gap",
    help: "Apps on one country chart but not on the other.", // gap
    fields: [
      select("from", "From", countries, "US"),
      select("to", "Not in", countries, "PK"),
      select("platform", "Platform", platforms, "ios"),
      select("chartType", "Chart", charts, "free"),
    ],
    rows: (d) => d.apps,
    info: (a) => `Rank #${a.rank}`,
  },
};

function Report({ report, price }) {
  const { user } = useAuth();
  const { wallet, reload } = useWallet();
  const [values, setValues] = useState(() =>
    Object.fromEntries(report.fields.map((f) => [f.name, f.value])),
  );
  const [rows, setRows] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const sheet = useRef(null);
  const admin = user.role === "admin";

  async function run() {
    sheet.current.close();
    setBusy(true);
    setMessage("");
    setRows(null);
    try {
      const data = await api(
        `/insights/${report.path}?${new URLSearchParams(values)}`,
      );
      setRows(report.rows(data));
      await reload();
    } catch (e) {
      setMessage(e.status === 402 ? "Not enough credits." : e.message);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {report.fields.map((f) => (
          <label key={f.name} className="text-sm font-semibold">
            {f.label}
            <select
              className="mt-1 w-full rounded-xl border border-line bg-surface p-2.5 font-normal"
              value={values[f.name]}
              onChange={(e) => {
                setValues({ ...values, [f.name]: e.target.value });
                setRows(null);
                setMessage("");
              }}
            >
              {f.options.map(([v, text]) => (
                <option key={v} value={v}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <button
        onClick={() => sheet.current.showModal()}
        disabled={busy}
        className="w-full rounded-xl bg-accent px-5 py-3 font-bold text-on-accent transition active:scale-95 disabled:opacity-50 md:w-auto"
      >
        {busy ? "Analyzing…" : "Run report"}
      </button>

      {message && (
        <p
          role="alert"
          className="rounded-xl border border-line bg-surface p-4"
        >
          {message}{" "}
          <Link to="/credits" className="font-bold text-accent">
            Get credits
          </Link>
        </p>
      )}

      {!rows && (
        <div className="relative space-y-2" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 ${busy ? "animate-pulse" : ""}`}
            >
              <span className="h-12 w-12 rounded-xl bg-line" />
              <span className="h-3 flex-1 rounded bg-line" />
            </div>
          ))}
          {!busy && (
            <Lock className="absolute inset-0 m-auto text-accent" size={32} />
          )}
        </div>
      )}

      {rows?.length === 0 && (
        <p className="rounded-2xl border border-line bg-surface p-6 text-center">
          No data for this report yet. No credits were used.
        </p>
      )}

      <ol className="space-y-2">
        {rows?.map((a, i) => (
          <li
            key={a.id}
            className="pop"
            style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
          >
            <Link
              to={`/apps/${a.appId}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:shadow-lg"
            >
              <span className="w-8 text-center font-display text-lg font-extrabold text-accent">
                {i + 1}
              </span>
              <img
                src={a.iconUrl}
                alt=""
                loading="lazy"
                className="h-12 w-12 rounded-xl"
              />
              <span className="min-w-0">
                <strong className="block truncate">{a.title}</strong>
                <span className="text-sm text-muted">{report.info(a)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <dialog
        ref={sheet}
        className="m-auto mb-0 w-full max-w-md rounded-t-3xl bg-surface p-6 text-ink backdrop:bg-black/50 md:mb-auto md:rounded-3xl"
      >
        <h2 className="text-xl font-extrabold">Run {report.title}?</h2>
        <p className="my-3 text-muted">
          {admin
            ? "Free for admins."
            : `Costs ${price ?? "…"} credits. You have ${wallet?.balance ?? "…"}. Running the same report again today is free, and empty results cost nothing.`}
        </p>
        <div className="flex gap-2">
          <button
            onClick={run}
            className="flex-1 rounded-xl bg-accent py-3 font-bold text-on-accent"
          >
            Confirm
          </button>
          <button
            onClick={() => sheet.current.close()}
            className="flex-1 rounded-xl border border-line py-3"
          >
            Cancel
          </button>
        </div>
      </dialog>
    </div>
  );
}

const icons = { opportunity: Target, rising: TrendingUp, gap: Globe };

export default function InsightsPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() =>
    Object.hasOwn(reports, params.get("tab"))
      ? params.get("tab")
      : "opportunity",
  );
  const [prices, setPrices] = useState({});

  useEffect(() => {
    api("/credits/prices")
      .then((d) => setPrices(d.prices))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-3xl font-extrabold">Reports</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {Object.entries(reports).map(([key, r]) => {
          const Icon = icons[key];
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={`rounded-2xl border-2 bg-surface p-4 text-left transition hover:-translate-y-1 ${tab === key ? "border-accent shadow-lg" : "border-line"}`}
            >
              <Icon className="text-accent" />
              <strong className="mt-2 block">{r.title}</strong>
              <span className="text-sm text-muted">{r.help}</span>
            </button>
          );
        })}
      </div>
      <Report
        key={tab}
        report={reports[tab]}
        price={prices[reports[tab].price]}
      />
    </div>
  );
}
