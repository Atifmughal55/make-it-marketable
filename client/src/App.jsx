import { useState, useEffect } from "react";
import Skeleton, { SkeletonCard } from "./components/ui/Skeleton";
import Tabs from "./components/ui/Tabs";
import Toggle from "./components/ui/Toggle";
import OriginMenu from "./components/ui/OriginMenu";
import ProgressButton from "./components/ui/ProgressButton";
import VelocityTilt from "./components/ui/VelocityTilt";
import HoldToConfirm from "./components/ui/HoldToConfirm";
import LiquidHeart from "./components/ui/LiquidHeart";

function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div style={{ padding: "40px" }}>
      <h1>Make It Marketable</h1>

      <h3 style={{ margin: "30px 0 15px" }}>Skeleton Handoff</h3>

      {loading ? (
        <>
          <SkeletonCard />
          <div style={{ marginTop: "12px" }}>
            <SkeletonCard />
          </div>
        </>
      ) : (
        <div>
          <h3>Popular Apps</h3>
          <p>App data loaded successfully!</p>
        </div>
      )}

      <h3 style={{ margin: "40px 0 15px" }}>Tab Pill Glide</h3>

      <Tabs
        items={[
          { label: "All Apps", value: "all" },
          { label: "Trending", value: "trending" },
          { label: "Popular", value: "popular" },
        ]}
        onChange={setActiveTab}
      />

      <p style={{ marginTop: "15px" }}>Selected tab: {activeTab}</p>

      <h3 style={{ margin: "40px 0 15px" }}>Toggle Squash</h3>

      <Toggle
        checked={notifications}
        onChange={setNotifications}
        label="Enable notifications"
      />

      <p>Notifications: {notifications ? "ON" : "OFF"}</p>

      <h3 style={{ margin: "40px 0 15px" }}>Origin-Aware Menu</h3>

      <OriginMenu
        items={[
          { label: "View Details", value: "details", icon: "↗" },
          { label: "Edit App", value: "edit", icon: "✎" },
          { label: "Delete App", value: "delete", icon: "⌫" },
        ]}
        onSelect={(value) => console.log("Selected:", value)}
      />

      <h3 style={{ margin: "40px 0 15px" }}>Button to Progress</h3>

      <ProgressButton
        duration={2500}
        onComplete={() => console.log("Analysis completed!")}
      >
        Start Analysis
      </ProgressButton>

      <h3 style={{ margin: "40px 0 15px" }}>Velocity Tilt</h3>

      <VelocityTilt>
        <div
          style={{
            width: "300px",
            minHeight: "170px",
            padding: "25px",
            borderRadius: "16px",
            background: "var(--bg-card)",
            border: "1px solid var(--border-color)",
            color: "var(--text-primary)",
            boxShadow: "0 12px 30px rgba(0,0,0,0.08)",
          }}
        >
          <h2>Popular App</h2>
          <p>Move your mouse over this card.</p>
          <strong style={{ color: "var(--accent)" }}>4.8 ★ Rating</strong>
        </div>
      </VelocityTilt>

      <h3 style={{ margin: "40px 0 15px" }}>Hold to Confirm</h3>

      <HoldToConfirm
        duration={1500}
        onConfirm={() => alert("Action Confirmed!")}
      >
        Delete Account
      </HoldToConfirm>

      <h3 style={{ margin: "40px 0 15px" }}>Liquid Heart</h3>

      <LiquidHeart />
    </div>
  );
}

export default App;
