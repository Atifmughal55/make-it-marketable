import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { useWallet } from "@/features/credits/WalletContext";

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
    help: "Zyada ratings magar kam score wali apps. Score sirf andaza hai.",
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
    help: "Pichle 7 din mein chart par upar aane wali aur nayi apps.",
    fields: [
      select("country", "Country", countries, "US"),
      select("platform", "Platform", platforms, "ios"),
      select("chartType", "Chart", charts, "free"),
    ],
    rows: (d) => [...d.rising, ...d.newEntries],
    info: (a) =>
      a.previousRank == null
        ? `New at #${a.rank}`
        : `#${a.rank}, ${a.change} upar`,
  },
  gap: {
    title: "Country gap",
    path: "country-gap",
    price: "gap",
    help: "Pehli country ke chart mein hain, doosri ke chart mein nahi.",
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
  const { reload } = useWallet();
  const [values, setValues] = useState(() =>
    Object.fromEntries(report.fields.map((f) => [f.name, f.value])),
  );
  const [rows, setRows] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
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
      setMessage(e.status === 402 ? "Credits kam hain." : e.message);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <p className="text-muted">{report.help}</p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {report.fields.map((f) => (
          <label key={f.name} className="text-sm">
            {f.label}
            <select
              className="mt-1 w-full rounded-lg border border-line bg-surface p-2.5"
              value={values[f.name]}
              onChange={(e) => {
                setValues({ ...values, [f.name]: e.target.value });
                setRows(null);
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
        onClick={run}
        disabled={busy}
        className="rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent disabled:opacity-50"
      >
        {busy
          ? "Loading…"
          : `Run report${price != null ? ` (${price} credits)` : ""}`}
      </button>
      {message && <p role="alert">{message}</p>}
      {rows?.length === 0 && (
        <p>Abhi is report ka data nahi. Credits nahi katay.</p>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {rows?.map((a) => (
          <li key={a.id}>
            <Link
              to={`/apps/${a.appId}`}
              className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"
            >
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
      </ul>
    </div>
  );
}

export default function InsightsPage() {
  const [tab, setTab] = useState("opportunity");
  const [prices, setPrices] = useState({});

  useEffect(() => {
    api("/credits/prices")
      .then((d) => setPrices(d.prices))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-2xl font-bold">Insights</h1>
      <div className="flex gap-2 overflow-x-auto">
        {Object.entries(reports).map(([key, r]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
            className={`shrink-0 rounded-full border border-line px-4 py-2 text-sm ${tab === key ? "bg-accent text-on-accent" : "bg-surface"}`}
          >
            {r.title}
          </button>
        ))}
      </div>
      <Report
        key={tab}
        report={reports[tab]}
        price={prices[reports[tab].price]}
      />
    </div>
  );
}
