import { useAuth } from "@/features/auth/AuthContext";
import LoginPage from "@/pages/LoginPage";

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="p-6 text-muted">Loading…</p>;
  if (!user) return <LoginPage />;

  return (
    <main className="p-6">
      <p>Welcome, {user.name}</p>
      <button className="underline" onClick={logout}>
        Log out
      </button>
    </main>
  );
}
