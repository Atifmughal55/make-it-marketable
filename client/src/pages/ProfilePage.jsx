import { useState } from "react";
import { BadgeCheck, MailWarning } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/features/auth/AuthContext";

const card = "rounded-2xl border border-line bg-surface p-5";
const field = "w-full rounded-xl border border-line bg-surface px-4 py-3";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  const resend = () =>
    api("/auth/resend-verification", { method: "POST" })
      .then((d) => setNotice(d.message))
      .catch((e) => setNotice(e.message));

  async function remove(e) {
    e.preventDefault();
    setError("");
    const { password, confirm } = Object.fromEntries(new FormData(e.target));
    try {
      await api("/auth/me", { method: "DELETE", body: { password, confirm } });
      await logout();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-extrabold">Profile</h1>

      <section className={`${card} flex items-center gap-4`}>
        <span className="grid h-14 w-14 place-items-center rounded-full bg-accent font-display text-2xl font-extrabold text-on-accent">
          {user.name[0].toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
      </section>

      <section className={`${card} flex flex-wrap items-center gap-3`}>
        {user.isEmailVerified ? (
          <>
            <BadgeCheck className="text-accent" /> Email verified
          </>
        ) : (
          <>
            <MailWarning className="text-accent" />
            <span className="mr-auto">
              Verify your email to get free credits.
            </span>
            <button
              onClick={resend}
              className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-on-accent"
            >
              Resend email
            </button>
          </>
        )}
        {notice && (
          <p role="status" className="w-full text-sm">
            {notice}
          </p>
        )}
      </section>

      <button onClick={logout} className={`${card} w-full font-bold`}>
        Log out
      </button>

      {user.role !== "admin" && (
        <section className={card}>
          <h2 className="font-bold">Delete account</h2>
          <p className="my-2 text-sm text-muted">
            You will be signed out and will no longer be able to log in.
          </p>
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="text-sm font-bold text-red-500"
            >
              Delete my account
            </button>
          ) : (
            <form onSubmit={remove} className="space-y-3">
              <input
                className={field}
                name="password"
                type="password"
                placeholder="Your password"
              />
              <input
                className={field}
                name="confirm"
                placeholder="Signed up with Google? Type DELETE"
              />
              {error && (
                <p role="alert" className="text-sm font-semibold">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <button className="rounded-xl bg-red-600 px-4 py-2.5 font-bold text-white">
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(false);
                    setError("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
