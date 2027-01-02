import { useState } from "react";
import { api } from "@/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { isNative } from "@/lib/platform";

const field = "w-full rounded-lg border border-line bg-surface px-3 py-3";
const titles = {
  login: "Log in",
  register: "Create account",
  forgot: "Reset password",
};

export default function LoginPage() {
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const switchTo = (next) => {
    setMode(next);
    setMessage("");
  };

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const body = Object.fromEntries(new FormData(e.target));
    try {
      if (mode === "login") await login(body);
      if (mode === "register") {
        await api("/auth/register", { method: "POST", body });
        setMode("login");
        setMessage("Account ban gaya. Email verify karein, phir login karein.");
      }
      if (mode === "forgot") {
        const data = await api("/auth/forgot-password", {
          method: "POST",
          body,
        });
        setMessage(data.message);
      }
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-bold">{titles[mode]}</h1>

        <form key={mode} onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <input
              className={field}
              name="name"
              placeholder="Name"
              minLength={2}
              maxLength={80}
              required
            />
          )}
          <input
            className={field}
            name="email"
            type="email"
            placeholder="Email"
            required
          />
          {mode !== "forgot" && (
            <input
              className={field}
              name="password"
              type="password"
              required
              minLength={mode === "register" ? 10 : undefined}
              placeholder={
                mode === "register" ? "Password (10+ characters)" : "Password"
              }
            />
          )}
          {message && (
            <p role="status" className="text-sm font-semibold">
              {message}
            </p>
          )}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-accent py-3 font-semibold text-on-accent disabled:opacity-50"
          >
            {busy ? "Please wait…" : titles[mode]}
          </button>
        </form>

        {mode === "login" && !isNative() && (
          <a
            className={`${field} block text-center`}
            href="/api/v1/auth/google"
          >
            Continue with Google
          </a>
        )}

        <div className="flex flex-wrap justify-between gap-2 text-sm text-accent">
          {mode === "login" ? (
            <>
              <button onClick={() => switchTo("register")}>
                Create account
              </button>
              <button onClick={() => switchTo("forgot")}>
                Forgot password?
              </button>
            </>
          ) : (
            <button onClick={() => switchTo("login")}>Back to log in</button>
          )}
        </div>
      </div>
    </main>
  );
}
