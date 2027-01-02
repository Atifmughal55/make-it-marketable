import { useCallback, useEffect, useState } from "react";
import { api } from "@/api/client";

const card = "rounded-xl border border-line bg-surface p-4";
const field = "rounded-lg border border-line bg-surface p-2";
const btn = "rounded-lg border border-line px-3 py-1.5 text-sm";
const row = `${card} flex flex-wrap items-center gap-2`;

function useLoad(path) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const load = useCallback(
    () =>
      api(path)
        .then(setData)
        .catch((e) => setMessage(e.message)),
    [path],
  );
  useEffect(() => {
    load();
  }, [load]);
  const send = async (url, method, body) => {
    try {
      await api(url, { method, body });
      setMessage("Done");
      await load();
    } catch (e) {
      setMessage(e.message);
    }
  };
  return { data, message, send };
}

function Stats() {
  const { data: s } = useLoad("/admin/stats");
  const { data: b, message, send } = useLoad("/admin/stats/business");
  if (!s || !b) return <p>{message || "Loading…"}</p>;
  const items = {
    Users: s.stats.users,
    Apps: s.stats.apps,
    "Active today": b.today.activeUsers,
    "Claims today": b.today.claims,
    "Pending payments": b.pendingPayments,
    "Credits issued": b.credits.issued,
    "Credits spent": b.credits.spent,
    Revenue: b.revenue.map((r) => `${r.currency} ${r.total}`).join(", ") || "0",
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Object.entries(items).map(([k, v]) => (
          <div key={k} className={card}>
            <p className="text-sm text-muted">{k}</p>
            <p className="text-xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <button className={btn} onClick={() => send("/admin/collect", "POST")}>
        Run data collection
      </button>
      <p role="status">{message}</p>
    </>
  );
}

function Users() {
  const [search, setSearch] = useState("");
  const { data, message, send } = useLoad(
    `/admin/users?search=${encodeURIComponent(search)}`,
  );

  const give = (u) => {
    const amount = Number(
      window.prompt(`${u.email}: credits (katne ke liye minus)`),
    );
    if (!amount) return;
    const reason = window.prompt("Wajah");
    if (reason)
      send(`/admin/users/${u.id}/credits`, "POST", { amount, reason });
  };

  return (
    <>
      <input
        className={field}
        placeholder="Search users"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <p role="status">{message}</p>
      {data?.users.map((u) => (
        <div key={u.id} className={row}>
          <span className="mr-auto min-w-0 break-all">
            {u.email} ({u.role}
            {u.deletedAt ? ", deleted" : ""})
          </span>
          {u.deletedAt ? (
            <button
              className={btn}
              onClick={() => send(`/admin/users/${u.id}/restore`, "POST")}
            >
              Restore
            </button>
          ) : (
            <>
              <button className={btn} onClick={() => give(u)}>
                Credits
              </button>
              <button
                className={btn}
                onClick={() =>
                  send(`/admin/users/${u.id}`, "PATCH", {
                    isActive: !u.isActive,
                  })
                }
              >
                {u.isActive ? "Block" : "Unblock"}
              </button>
            </>
          )}
        </div>
      ))}
    </>
  );
}

function Payments() {
  const { data, message, send } = useLoad("/admin/payments");
  const review = (p, status) => {
    if (
      window.confirm(
        `${status}: ${p.transactionRef}, ${p.currency} ${p.amount}?`,
      )
    ) {
      send(`/admin/payments/${p.id}`, "PATCH", { status });
    }
  };
  return (
    <>
      <p role="status">{message}</p>
      {data?.payments.map((p) => (
        <div key={p.id} className={row}>
          <span className="mr-auto">
            {p.user?.email}, {p.packageName}, {p.currency} {p.amount},{" "}
            {p.transactionRef}
          </span>
          {p.status === "pending" ? (
            <>
              <button className={btn} onClick={() => review(p, "approved")}>
                Approve
              </button>
              <button className={btn} onClick={() => review(p, "rejected")}>
                Reject
              </button>
            </>
          ) : (
            <span>{p.status}</span>
          )}
        </div>
      ))}
    </>
  );
}

function Pricing() {
  const packs = useLoad("/admin/packages");
  const prices = useLoad("/credits/prices");

  async function add(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    await packs.send("/admin/packages", "POST", {
      name: f.name,
      credits: Number(f.credits),
      price: Number(f.price),
    });
    e.target.reset();
  }

  return (
    <>
      <h2 className="font-semibold">Packages</h2>
      <p role="status">{packs.message}</p>
      {packs.data?.packages.map((p) => (
        <div key={p.id} className={row}>
          <span className="mr-auto">
            {p.name}: {p.credits} credits, {p.currency} {p.price}
          </span>
          <button
            className={btn}
            onClick={() =>
              packs.send(`/admin/packages/${p.id}`, "PATCH", {
                isActive: !p.isActive,
              })
            }
          >
            {p.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      ))}
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input className={field} name="name" placeholder="Name" required />
        <input
          className={field}
          name="credits"
          type="number"
          min="1"
          placeholder="Credits"
          required
        />
        <input
          className={field}
          name="price"
          type="number"
          min="1"
          placeholder="Price"
          required
        />
        <button className={btn}>Add</button>
      </form>

      <h2 className="font-semibold">Feature prices</h2>
      <p role="status">{prices.message}</p>
      {prices.data &&
        Object.entries(prices.data.prices).map(([key, cost]) => (
          <label key={key} className={row}>
            <span className="mr-auto">{key}</span>
            <input
              className={`${field} w-24`}
              type="number"
              min="0"
              max="1000"
              defaultValue={cost}
              onBlur={(e) =>
                Number(e.target.value) !== cost &&
                prices.send(`/admin/prices/${key}`, "PUT", {
                  cost: Number(e.target.value),
                })
              }
            />
          </label>
        ))}
    </>
  );
}

const tabs = { Stats, Users, Payments, Pricing };

export default function AdminPage() {
  const [tab, setTab] = useState("Stats");
  const View = tabs[tab];
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-2xl font-bold">Admin</h1>
      <div className="flex gap-2 overflow-x-auto">
        {Object.keys(tabs).map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={`${btn} ${tab === name ? "bg-accent text-on-accent" : ""}`}
          >
            {name}
          </button>
        ))}
      </div>
      <View />
    </div>
  );
}
