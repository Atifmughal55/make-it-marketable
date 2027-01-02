import { Link, NavLink, Outlet } from "react-router-dom";
import {
  Bookmark,
  Coins,
  Compass,
  FileBarChart,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Shield,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useWallet } from "@/features/credits/WalletContext";
import { useTheme } from "@/hooks/useTheme";

const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/explore", "Discover", Compass],
  ["/insights", "Reports", FileBarChart],
  ["/compare", "Compare", GitCompare],
  ["/watchlist", "Saved", Bookmark],
  ["/credits", "Credits", Coins],
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { wallet } = useWallet();
  const [theme, setTheme] = useTheme();

  return (
    <div className="min-h-dvh md:flex">
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:flex-col md:gap-1 md:border-t-0 md:border-r md:p-4">
        <span className="hidden px-3 py-4 font-display text-xl font-extrabold md:block">
          Make it Marketable
        </span>
        {links.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-xs transition md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-3 md:text-sm ${
                isActive
                  ? "font-bold text-accent md:bg-accent md:text-on-accent"
                  : "text-muted md:hover:bg-bg"
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-end gap-2 border-b border-line bg-surface px-4 py-3">
          <Link
            to="/credits"
            className="mr-auto flex items-center gap-2 rounded-full bg-bg px-3 py-1.5 text-sm font-bold"
          >
            <Coins size={16} className="text-accent" />
            {wallet?.balance ?? "…"} credits
          </Link>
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
            className="rounded-lg border border-line bg-surface p-1.5 text-sm"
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
        <main className="p-4 pb-28 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
