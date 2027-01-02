import { NavLink, Outlet, Link } from "react-router-dom";
import {
  Coins,
  Compass,
  Home,
  LogOut,
  Sparkles,
  Star,
  Shield,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useWallet } from "@/features/credits/WalletContext";
import { useTheme } from "@/hooks/useTheme";

const links = [
  ["/", "Home", Home],
  ["/explore", "Explore", Compass],
  ["/insights", "Insights", Sparkles],
  ["/watchlist", "Watchlist", Star],
  ["/credits", "Credits", Coins],
];

const linkClass = ({ isActive }) =>
  `flex flex-col items-center gap-1 rounded-lg p-2 text-xs md:flex-row md:gap-3 md:text-sm ${
    isActive ? "font-semibold text-accent" : "text-muted"
  }`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { wallet, claim } = useWallet();
  const [theme, setTheme] = useTheme();

  return (
    <div className="min-h-dvh md:flex">
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:flex md:h-dvh md:w-56 md:flex-col md:gap-1 md:border-t-0 md:border-r md:p-4">
        <strong className="hidden p-2 md:block">Make it Marketable</strong>
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === "/"} className={linkClass}>
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-end gap-2 border-b border-line bg-surface p-3">
          <span className="mr-auto flex items-center gap-1 font-semibold">
            <Coins size={18} className="text-accent" /> {wallet?.balance ?? "…"}
          </span>
          {wallet?.canClaim && (
            <button
              onClick={claim}
              className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-on-accent"
            >
              Daily credits
            </button>
          )}
          {user.role === "admin" && (
            <Link
              to="/admin"
              aria-label="Admin panel"
              className="p-2 text-accent"
            >
              <Shield size={18} />
            </Link>
          )}
          <select
            aria-label="Theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="rounded-lg border border-line bg-surface p-2 text-sm"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <button
            aria-label="Log out"
            onClick={logout}
            className="p-2 text-muted"
          >
            <LogOut size={18} />
          </button>
        </header>
        <main className="p-4 pb-24 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
