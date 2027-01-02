import { useState } from "react";
import { BarChart3, Eye, EyeOff, Gift, Target } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { isNative } from "@/lib/platform";

const field = "w-full rounded-xl border border-line bg-surface px-4 py-3";
const titles = {
  login: "Log in",
  register: "Create account",
  forgot: "Reset password",
};
const perks = [
  [Target, "Find weak competitors"],
  [BarChart3, "Compare ratings by country"],
  [Gift, "Free credits every day"],
];

export default function LoginPage() {
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const switchTo = (next) => {
    setMode(next);
    setMessage("");
    setShow(false);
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
        setMessage("Account created. Verify your email, then log in.");
      }
      if (mode === "forgot")
        setMessage(
          (await api("/auth/forgot-password", { method: "POST", body }))
            .message,
        );
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <section className="flex flex-col justify-center gap-5 bg-gradient-to-br from-[#5b3df5] to-[#2a1a8f] p-8 text-white md:p-14">
        <h1 className="text-3xl font-extrabold md:text-5xl">
          Build apps people actually want.
        </h1>
        <ul className="space-y-3">
          {perks.map(([Icon, text]) => (
            <li key={text} className="flex items-center gap-3">
              <Icon size={20} />
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid place-items-center p-6">
        <div key={mode} className="pop w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-extrabold">{titles[mode]}</h2>
          <form onSubmit={submit} className="space-y-3">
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
              <div className="relative">
                <input
                  className={`${field} pr-12`}
                  name="password"
                  type={show ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 10 : undefined}
                  placeholder={
                    mode === "register"
                      ? "Password (10+ characters)"
                      : "Password"
                  }
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                  className="absolute inset-y-0 right-3 text-muted"
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            )}
            {message && (
              <p role="status" className="text-sm font-semibold">
                {message}
              </p>
            )}
            <button
              disabled={busy}
              className="w-full rounded-xl bg-accent py-3 font-bold text-on-accent active:scale-95 disabled:opacity-50"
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
          <div className="flex justify-between text-sm font-semibold text-accent">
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
      </section>
    </main>
  );
}
