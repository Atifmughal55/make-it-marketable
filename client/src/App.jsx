import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { WalletProvider } from "@/features/credits/WalletContext";
import AppLayout from "@/layouts/AppLayout";
import LoginPage from "@/pages/LoginPage";
import ExplorePage from "./pages/ExplorePage";
import AppDetailPage from "./pages/AppDetailPage";
import InsightsPage from "./pages/InsightsPage";
import CreditsPage from "./pages/CreditsPage";
import HomePage from "./pages/HomePage";
import WatchlistPage from "./pages/WatchlistPage";
import AdminPage from "./pages/AdminPage";
import ProfilePage from "./pages/ProfilePage";
import ComparePage from "./pages/ComparePage";

const Soon = ({ title }) => <h1 className="text-2xl font-bold">{title}</h1>;

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <p className="p-6 text-muted">Loading…</p>;
  if (!user) return <LoginPage />;

  return (
    <WalletProvider key={user.id}>
      <Routes>
        <Route element={<AppLayout />}>
          {user.role === "admin" && (
            <Route path="admin" element={<AdminPage />} />
          )}
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="apps/:id" element={<AppDetailPage />} />
          <Route path="insights" element={<InsightsPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="watchlist" element={<WatchlistPage />} />
          <Route path="credits" element={<CreditsPage />} />
          <Route path="*" element={<Navigate to="/" />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Routes>
    </WalletProvider>
  );
}
