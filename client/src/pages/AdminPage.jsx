import { api } from "@/api/client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AppWindow,
  Banknote,
  Clock,
  Coins,
  Users as UsersIcon,
} from "lucide-react";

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

  const tiles = [
    [UsersIcon, "Users", s.stats.users],
    [Activity, "Active today", b.today.activeUsers],
    [AppWindow, "Apps", s.stats.apps],
    [
      Banknote,
      "Revenue",
      b.revenue.map((r) => `${r.currency} ${r.total}`).join(", ") || "0",
    ],
    [Clock, "Pending payments", b.pendingPayments],
    [Coins, "Credits spent", b.credits.spent],
  ];
  const max = Math.max(1, ...b.usage.map((u) => u.credits));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {tiles.map(([Icon, label, value]) => (
          <div key={label} className={`${card} pop`}>
            <Icon className="mb-2 text-accent" size={20} />
            <p className="text-sm text-muted">{label}</p>
            <p className="font-display text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">Credits spent by feature</h2>
        {b.usage.length === 0 && <p className="text-muted">No usage yet.</p>}
        {b.usage.map((u) => (
          <div key={u.feature}>
            <div className="flex justify-between text-sm capitalize">
              <span>{u.feature}</span>
              <span>
                {u.credits} credits, {u.uses} uses
              </span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${(u.credits / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </section>
      <button className={btn} onClick={() => send("/admin/collect", "POST")}>
        Run data collection
      </button>
      <p role="status">{message}</p>
    </div>
  );
}

function Dialog({ title, onClose, onSubmit, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[90%] max-w-sm rounded-3xl bg-surface p-6 text-ink backdrop:bg-black/50"
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(Object.fromEntries(new FormData(e.target)));
          onClose();
        }}
      >
        <h2 className="text-lg font-bold">{title}</h2>
        {children}
        <div className="flex gap-2">
          <button className="flex-1 rounded-xl bg-accent py-2.5 font-bold text-on-accent">
            Confirm
          </button>
          <button type="button" onClick={onClose} className={`${btn} flex-1`}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
function Users() {
  const [search, setSearch] = useState("");
  const { data, message, send } = useLoad(
    `/admin/users?search=${encodeURIComponent(search)}`,
  );
  const [target, setTarget] = useState(null);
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
              <button className={btn} onClick={() => setTarget(u)}>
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
      {target && (
        <Dialog
          title={`Adjust credits: ${target.email}`}
          onClose={() => setTarget(null)}
          onSubmit={(f) =>
            send(`/admin/users/${target.id}/credits`, "POST", {
              amount: Number(f.amount),
              reason: f.reason,
            })
          }
        >
          <input
            className={`${field} w-full`}
            name="amount"
            type="number"
            placeholder="Amount (use minus to deduct)"
            required
          />
          <input
            className={`${field} w-full`}
            name="reason"
            minLength={3}
            maxLength={200}
            placeholder="Reason"
            required
          />
        </Dialog>
      )}
    </>
  );
}

function Payments() {
  const { data, message, send } = useLoad("/admin/payments");
  const [pending, setPending] = useState(null);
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
              <button
                className={btn}
                onClick={() => setPending({ p, status: "approved" })}
              >
                Approve
              </button>
              <button
                className={btn}
                onClick={() => setPending({ p, status: "rejected" })}
              >
                Reject
              </button>
            </>
          ) : (
            <span>{p.status}</span>
          )}
        </div>
      ))}
      {pending && (
        <Dialog
          title={`Mark as ${pending.status}?`}
          onClose={() => setPending(null)}
          onSubmit={() =>
            send(`/admin/payments/${pending.p.id}`, "PATCH", {
              status: pending.status,
            })
          }
        >
          <p className="text-sm text-muted">
            {pending.p.transactionRef}, {pending.p.currency} {pending.p.amount}.
            Check your bank statement first.
          </p>
        </Dialog>
      )}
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
